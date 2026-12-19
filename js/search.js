// This is AI-generated.
// I did not look through this at all.
// I will do no maintenance to this code.


// Global variables
let bugData = [];
let lookupTables = {};
let activeFilters = {
    projects: [],
    categories: [],
    severities: [],
    authors: [],
    participators: [],
    resolutions: [],
    dateAddedMin: null,
    dateAddedMax: null,
    dateModifiedMin: null,
    dateModifiedMax: null,
    searchText: '',
    searchInDesc: false,
    searchInComments: false,
    useRegex: false
};

// 'simple' = one value per dropdown filter, 'advanced' = multiple values via "+"
let filterMode = 'simple';
const DROPDOWN_FILTERS = ['project', 'category', 'severity', 'author', 'participator', 'resolution'];
const FILTER_ARRAY_KEYS = {
    project: 'projects',
    category: 'categories',
    severity: 'severities',
    author: 'authors',
    participator: 'participators',
    resolution: 'resolutions'
};
// In simple mode, date inputs apply on change instead of via "+"
const DATE_INPUT_KEYS = {
    'date-added-min': 'dateAddedMin',
    'date-added-max': 'dateAddedMax',
    'date-modified-min': 'dateModifiedMin',
    'date-modified-max': 'dateModifiedMax'
};

// Options that have been removed from dropdowns and added to active filters
let removedOptions = {
    projects: [],
    categories: [],
    severities: [],
    authors: [],
    participators: [],
    resolutions: []
};

document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    loadData();
});

function setupEventListeners() {
    document.getElementById('search-button').addEventListener('click', performSearch);
    document.getElementById('search-input').addEventListener('keypress', e => { 
        if (e.key === 'Enter') performSearch(); 
    });
    
    document.getElementById('add-project').addEventListener('click', () => addFilter('project'));
    document.getElementById('add-category').addEventListener('click', () => addFilter('category'));
    document.getElementById('add-severity').addEventListener('click', () => addFilter('severity'));
    document.getElementById('add-author').addEventListener('click', () => addFilter('author'));
    document.getElementById('add-participator').addEventListener('click', () => addFilter('participator'));
    document.getElementById('add-resolution').addEventListener('click', () => addFilter('resolution'));
    document.getElementById('add-date-added').addEventListener('click', addDateAddedFilter);
    document.getElementById('add-date-modified').addEventListener('click', addDateModifiedFilter);
    
    document.getElementById('clear-filters').addEventListener('click', clearFilters);
    
    document.getElementById('search-description').addEventListener('change', function() {
        activeFilters.searchInDesc = this.checked;
        if (this.checked && bugData.length) loadBugText().catch(() => {});
        updateActiveFiltersDisplay();
    });
    
    document.getElementById('search-comments').addEventListener('change', function() {
        activeFilters.searchInComments = this.checked;
        if (this.checked && bugData.length) loadBugText().catch(() => {});
        updateActiveFiltersDisplay();
    });
    
    document.getElementById('search-regex').addEventListener('change', function() {
        activeFilters.useRegex = this.checked;
        updateActiveFiltersDisplay();
    });

    document.getElementById('mode-simple').addEventListener('change', () => setFilterMode('simple'));
    document.getElementById('mode-advanced').addEventListener('change', () => setFilterMode('advanced'));

    DROPDOWN_FILTERS.forEach(filterType => {
        document.getElementById(`filter-${filterType}`).addEventListener('change', function() {
            if (filterMode !== 'simple') return;
            activeFilters[FILTER_ARRAY_KEYS[filterType]] = this.value ? [this.value] : [];
            if (filterType === 'project') onProjectsChanged();
            updateActiveFiltersDisplay();
            performSearch();
        });
    });

    Object.entries(DATE_INPUT_KEYS).forEach(([inputId, key]) => {
        document.getElementById(inputId).addEventListener('change', function() {
            if (filterMode !== 'simple') return;
            activeFilters[key] = this.value || null;
            updateActiveFiltersDisplay();
            performSearch();
        });
    });

    applyFilterModeUI();

    document.getElementById('search-input').addEventListener('input', function() {
        activeFilters.searchText = this.value.trim();
        updateActiveFiltersDisplay();
    });
}

function setFilterMode(mode) {
    if (mode === filterMode) return;
    resetDropdownFilters();
    filterMode = mode;
    applyFilterModeUI();
    updateActiveFiltersDisplay();
    performSearch();
}

function applyFilterModeUI() {
    [...DROPDOWN_FILTERS, 'date-added', 'date-modified'].forEach(filterType => {
        document.getElementById(`add-${filterType}`).style.display = filterMode === 'advanced' ? '' : 'none';
    });
}

// Clears category/severity/author/participator/resolution filters and restores dropdowns
function resetDropdownFilters() {
    DROPDOWN_FILTERS.forEach(filterType => {
        const key = FILTER_ARRAY_KEYS[filterType];
        restoreRemovedOptions(filterType, removedOptions[key]);
        removedOptions[key] = [];
        activeFilters[key] = [];
        document.getElementById(`filter-${filterType}`).value = '';
    });
    refreshCategoryOptions();
}

// Returns a predicate for the search term, or null if the regex is invalid
function buildTextMatcher(term, useRegex) {
    if (useRegex) {
        let regex;
        try {
            regex = new RegExp(term, 'i');
        } catch (e) {
            return null;
        }
        return text => regex.test(text);
    }
    // Case-insensitive regex on the escaped term avoids lowercasing every text on each search
    const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    return text => regex.test(text);
}

function addFilter(filterType) {
    const select = document.getElementById(`filter-${filterType}`);
    const selectedValue = select.value;
    
    if (!selectedValue) return; // Nothing selected
    
    let filterArray;
    let optionsArray;
    let lookupTable;
    
    switch(filterType) {
        case 'project':
            filterArray = activeFilters.projects;
            optionsArray = removedOptions.projects;
            lookupTable = lookupTables.projects;
            break;
        case 'category':
            filterArray = activeFilters.categories;
            optionsArray = removedOptions.categories;
            lookupTable = lookupTables.categories;
            break;
        case 'severity':
            filterArray = activeFilters.severities;
            optionsArray = removedOptions.severities;
            lookupTable = lookupTables.severities;
            break;
        case 'author':
            filterArray = activeFilters.authors;
            optionsArray = removedOptions.authors;
            lookupTable = lookupTables.users;
            break;
        case 'participator':
            filterArray = activeFilters.participators;
            optionsArray = removedOptions.participators;
            lookupTable = lookupTables.users;
            break;
        case 'resolution':
            filterArray = activeFilters.resolutions;
            optionsArray = removedOptions.resolutions;
            lookupTable = lookupTables.resolutions;
            break;
    }
    
    if (!filterArray.includes(selectedValue)) {
        filterArray.push(selectedValue);
        
        // Remove from dropdown
        for (let i = 0; i < select.options.length; i++) {
            if (select.options[i].value === selectedValue) {
                optionsArray.push({
                    value: selectedValue,
                    text: select.options[i].text
                });
                select.remove(i);
                break;
            }
        }
        
        // Reset select to first option
        select.selectedIndex = 0;
        if (filterType === 'project') onProjectsChanged();
        
        // Update display
        updateActiveFiltersDisplay();
        performSearch();
    }
}

function addDateAddedFilter() {
    const minDate = document.getElementById('date-added-min').value;
    const maxDate = document.getElementById('date-added-max').value;
    
    if (minDate) {
        activeFilters.dateAddedMin = minDate;
    }
    
    if (maxDate) {
        activeFilters.dateAddedMax = maxDate;
    }
    
    if (minDate || maxDate) {
        updateActiveFiltersDisplay();
        performSearch();
    }
}

function addDateModifiedFilter() {
    const minDate = document.getElementById('date-modified-min').value;
    const maxDate = document.getElementById('date-modified-max').value;
    
    if (minDate) {
        activeFilters.dateModifiedMin = minDate;
    }
    
    if (maxDate) {
        activeFilters.dateModifiedMax = maxDate;
    }
    
    if (minDate || maxDate) {
        updateActiveFiltersDisplay();
        performSearch();
    }
}

function removeFilter(filterType, value) {
    let filterArray;
    let optionsArray;
    let select;

    if (filterMode === 'simple' && DROPDOWN_FILTERS.includes(filterType)) {
        activeFilters[FILTER_ARRAY_KEYS[filterType]] = [];
        document.getElementById(`filter-${filterType}`).value = '';
        if (filterType === 'project') onProjectsChanged();
        updateActiveFiltersDisplay();
        performSearch();
        return;
    }

    switch(filterType) {
        case 'project':
            filterArray = activeFilters.projects;
            optionsArray = removedOptions.projects;
            select = document.getElementById('filter-project');
            break;
        case 'category':
            filterArray = activeFilters.categories;
            optionsArray = removedOptions.categories;
            select = document.getElementById('filter-category');
            break;
        case 'severity':
            filterArray = activeFilters.severities;
            optionsArray = removedOptions.severities;
            select = document.getElementById('filter-severity');
            break;
        case 'author':
            filterArray = activeFilters.authors;
            optionsArray = removedOptions.authors;
            select = document.getElementById('filter-author');
            break;
        case 'participator':
            filterArray = activeFilters.participators;
            optionsArray = removedOptions.participators;
            select = document.getElementById('filter-participator');
            break;
        case 'resolution':
            filterArray = activeFilters.resolutions;
            optionsArray = removedOptions.resolutions;
            select = document.getElementById('filter-resolution');
            break;
        case 'dateAddedMin':
            activeFilters.dateAddedMin = null;
            document.getElementById('date-added-min').value = '';
            updateActiveFiltersDisplay();
            performSearch();
            return;
        case 'dateAddedMax':
            activeFilters.dateAddedMax = null;
            document.getElementById('date-added-max').value = '';
            updateActiveFiltersDisplay();
            performSearch();
            return;
        case 'dateModifiedMin':
            activeFilters.dateModifiedMin = null;
            document.getElementById('date-modified-min').value = '';
            updateActiveFiltersDisplay();
            performSearch();
            return;
        case 'dateModifiedMax':
            activeFilters.dateModifiedMax = null;
            document.getElementById('date-modified-max').value = '';
            updateActiveFiltersDisplay();
            performSearch();
            return;
        case 'searchText':
            activeFilters.searchText = '';
            document.getElementById('search-input').value = '';
            updateActiveFiltersDisplay();
            performSearch();
            return;
        case 'searchInDesc':
            activeFilters.searchInDesc = false;
            document.getElementById('search-description').checked = false;
            updateActiveFiltersDisplay();
            performSearch();
            return;
        case 'searchInComments':
            activeFilters.searchInComments = false;
            document.getElementById('search-comments').checked = false;
            updateActiveFiltersDisplay();
            performSearch();
            return;
        case 'useRegex':
            activeFilters.useRegex = false;
            document.getElementById('search-regex').checked = false;
            updateActiveFiltersDisplay();
            performSearch();
            return;
    }
    
    const index = filterArray.indexOf(value);
    if (index !== -1) {
        filterArray.splice(index, 1);
        
        // Find the option in removedOptions and add it back to the select
        for (let i = 0; i < optionsArray.length; i++) {
            if (optionsArray[i].value === value) {
                const option = document.createElement('option');
                option.value = optionsArray[i].value;
                option.text = optionsArray[i].text;
                select.add(option);
                optionsArray.splice(i, 1);
                break;
            }
        }
        if (filterType === 'project') onProjectsChanged();
        if (filterType === 'category') refreshCategoryOptions();
        
        // Update display
        updateActiveFiltersDisplay();
        performSearch();
    }
}

function updateActiveFiltersDisplay() {
    const container = document.getElementById('active-filters');
    container.innerHTML = '<span class="bold">Active Filters:</span> ';
    
    let hasFilters = false;
    
    if (activeFilters.searchText) {
        hasFilters = true;
        appendFilterTag(container, 'Search', escapeHTML(activeFilters.searchText), () => removeFilter('searchText'));
    }
    
    if (activeFilters.searchInDesc) {
        hasFilters = true;
        appendFilterTag(container, 'Search in', 'Descriptions', () => removeFilter('searchInDesc'));
    }
    
    if (activeFilters.searchInComments) {
        hasFilters = true;
        appendFilterTag(container, 'Search in', 'Comments', () => removeFilter('searchInComments'));
    }

    if (activeFilters.useRegex) {
        hasFilters = true;
        appendFilterTag(container, 'Mode', 'Regex', () => removeFilter('useRegex'));
    }
    
    activeFilters.projects.forEach(projectId => {
        hasFilters = true;
        appendFilterTag(container, 'Project', lookupTables.projects[projectId], 
                    () => removeFilter('project', projectId));
    });
    
    activeFilters.categories.forEach(categoryId => {
        hasFilters = true;
        appendFilterTag(container, 'Category', lookupTables.categories[categoryId], 
                    () => removeFilter('category', categoryId));
    });
    
    activeFilters.severities.forEach(severityId => {
        hasFilters = true;
        appendFilterTag(container, 'Severity', lookupTables.severities[severityId], 
                    () => removeFilter('severity', severityId));
    });
    
    activeFilters.authors.forEach(authorId => {
        hasFilters = true;
        appendFilterTag(container, 'Author', lookupTables.users[authorId], 
                    () => removeFilter('author', authorId));
    });
    
    activeFilters.participators.forEach(participatorId => {
        hasFilters = true;
        appendFilterTag(container, 'Participator', lookupTables.users[participatorId], 
                    () => removeFilter('participator', participatorId));
    });
    
    activeFilters.resolutions.forEach(resolutionId => {
        hasFilters = true;
        appendFilterTag(container, 'Resolution', lookupTables.resolutions[resolutionId], 
                    () => removeFilter('resolution', resolutionId));
    });
    
    if (activeFilters.dateAddedMin) {
        hasFilters = true;
        appendFilterTag(container, 'Added after', formatDate(activeFilters.dateAddedMin), 
                    () => removeFilter('dateAddedMin'));
    }
    
    if (activeFilters.dateAddedMax) {
        hasFilters = true;
        appendFilterTag(container, 'Added before', formatDate(activeFilters.dateAddedMax), 
                    () => removeFilter('dateAddedMax'));
    }
    
    if (activeFilters.dateModifiedMin) {
        hasFilters = true;
        appendFilterTag(container, 'Modified after', formatDate(activeFilters.dateModifiedMin), 
                    () => removeFilter('dateModifiedMin'));
    }
    
    if (activeFilters.dateModifiedMax) {
        hasFilters = true;
        appendFilterTag(container, 'Modified before', formatDate(activeFilters.dateModifiedMax), 
                    () => removeFilter('dateModifiedMax'));
    }
    
    if (!hasFilters) {
        container.innerHTML += '<span class="italic small">No filters applied. Select filters above.</span>';
    }
}

function appendFilterTag(container, type, value, removeCallback) {
    const tag = document.createElement('span');
    tag.className = 'filter-tag';
    tag.style.marginRight = '5px';
    tag.innerHTML = `
        <span class="bold small">${type}:</span>
        <span class="small">${value}</span>
        <a href="#" class="small bold" title="Remove this filter"> × </a>
    `;
    tag.querySelector('a').addEventListener('click', function(e) {
        e.preventDefault();
        removeCallback();
    });
    container.appendChild(tag);
}

function clearFilters() {
    document.getElementById('search-input').value = '';
    document.getElementById('search-description').checked = false;
    document.getElementById('search-comments').checked = false;
    document.getElementById('search-regex').checked = false;

    document.getElementById('date-added-min').value = '';
    document.getElementById('date-added-max').value = '';
    document.getElementById('date-modified-min').value = '';
    document.getElementById('date-modified-max').value = '';
    
    activeFilters = {
        projects: [],
        categories: [],
        severities: [],
        authors: [],
        participators: [],
        resolutions: [],
        dateAddedMin: null,
        dateAddedMax: null,
        dateModifiedMin: null,
        dateModifiedMax: null,
        searchText: '',
        searchInDesc: false,
        searchInComments: false,
        useRegex: false
    };

    restoreRemovedOptions('project', removedOptions.projects);
    restoreRemovedOptions('severity', removedOptions.severities);
    restoreRemovedOptions('author', removedOptions.authors);
    restoreRemovedOptions('participator', removedOptions.participators);
    restoreRemovedOptions('resolution', removedOptions.resolutions);
    
    removedOptions = {
        projects: [],
        categories: [],
        severities: [],
        authors: [],
        participators: [],
        resolutions: []
    };

    DROPDOWN_FILTERS.forEach(filterType => {
        document.getElementById(`filter-${filterType}`).value = '';
    });
    refreshCategoryOptions();

    updateActiveFiltersDisplay();
    displayResults(bugData);
}

function restoreRemovedOptions(filterType, optionsArray) {
    const select = document.getElementById(`filter-${filterType}`);
    
    optionsArray.forEach(option => {
        const newOption = document.createElement('option');
        newOption.value = option.value;
        newOption.text = option.text;
        select.add(newOption);
    });
}

// Descriptions and comment text live in a separate file, fetched only when a search needs them
let bugTextPromise = null;
let bugTextLoaded = false;

function loadBugText() {
    if (!bugTextPromise) {
        bugTextPromise = fetch('/json/bug_text.json')
            .then(response => response.json())
            .then(texts => {
                texts.forEach(([description, commentTexts], i) => {
                    const bug = bugData[i];
                    bug.description = description;
                    bug.comments = commentTexts.map(text => ({ text }));
                });
                bugTextLoaded = true;
            })
            .catch(error => {
                bugTextPromise = null;
                throw error;
            });
    }
    return bugTextPromise;
}

// bug_index.json is columnar ({field: [values...]}); must match INDEX_FIELDS in split_bug_data.py
const INDEX_FIELDS = ['id', 'category_id', 'author_id', 'severity_id', 'status_id',
                      'resolution_id', 'date_added', 'date_modified'];

// Bug dates are kept as minutes since this epoch. The source times have no time zone,
// so all conversions use UTC math to keep them exactly as recorded.
const DATE_EPOCH = Date.UTC(2004, 0, 1);

// 'YYYY-MM-DD' from a date input -> minutes at the start of that day plus extraDays, or null
function dayToMinutes(day, extraDays) {
    if (!day) return null;
    const [y, m, d] = day.split('-').map(Number);
    return (Date.UTC(y, m - 1, d + extraDays) - DATE_EPOCH) / 60000;
}

// ids are gaps from the previous id, date_added is minutes since the previous bug's date_added,
// date_modified is minutes after the same bug's date_added, or -k for "same as bug i-k".
// participants are comment authors other than the bug author, each listed once.
function expandBugIndex(columns, summaries) {
    const count = columns.id.length;
    const bugs = new Array(count);
    let id = 0;
    let added = 0;
    for (let i = 0; i < count; i++) {
        const bug = {};
        INDEX_FIELDS.forEach(field => { bug[field] = columns[field][i]; });
        id += columns.id[i];
        added += columns.date_added[i];
        bug.id = String(id).padStart(7, '0');
        bug.date_added = added;
        const modified = columns.date_modified[i];
        bug.date_modified = modified < 0 ? bugs[i + modified].date_modified : added + modified;
        bug.summary = `${bug.id}: ${summaries[i]}`;
        bug.participants = columns.participants[i];
        bug.comments = []; // filled with { text } by loadBugText
        bugs[i] = bug;
    }
    return bugs;
}

function loadData() {
    Promise.all([
        fetch('/json/bug_index.json').then(response => response.json()),
        fetch('/json/bug_summaries.txt')
            .then(response => response.arrayBuffer())
            .then(buffer => new TextDecoder('windows-1251').decode(buffer).split('\n')),
        fetch('/json/lookup_tables.json').then(response => response.json())
    ])
        .then(([columns, summaries, lookups]) => {
            bugData = expandBugIndex(columns, summaries);
            lookupTables = lookups;
            populateFilters();
            if (activeFilters.searchInDesc || activeFilters.searchInComments) loadBugText();
        })
        .catch(error => {
            console.error('Error loading data:', error);
            document.getElementById('search-results').innerHTML = '<table cellspacing="1" class="width100"><tr class="row-2"><td class="center">Error loading data. Please refresh the page.</td></tr></table>';
        });
}

// Category names look like "[Project] Category"; split them so projects can be filtered on their own
let categoryProject = {};
let categoryShortName = {};

function buildProjectTables() {
    const projectIds = {};
    lookupTables.projects = {};
    Object.entries(lookupTables.categories).forEach(([id, name]) => {
        const match = name.match(/^\[(.*?)\] ?(.*)$/);
        const project = match ? match[1] : '';
        if (!(project in projectIds)) {
            projectIds[project] = String(Object.keys(projectIds).length + 1);
            lookupTables.projects[projectIds[project]] = project || '(none)';
        }
        categoryProject[id] = projectIds[project];
        categoryShortName[id] = match ? (match[2] || '(general)') : name;
    });
    bugData.forEach(bug => { bug.project_id = categoryProject[bug.category_id]; });
}

// Drops selected categories that no longer belong to a selected project, then rebuilds the list
function onProjectsChanged() {
    const projects = activeFilters.projects;
    if (projects.length) {
        activeFilters.categories = activeFilters.categories.filter(id => projects.includes(categoryProject[id]));
    }
    refreshCategoryOptions();
}

// Category dropdown shows all categories, or only those of the selected project(s)
function refreshCategoryOptions() {
    const select = document.getElementById('filter-category');
    const current = select.value;
    const projects = activeFilters.projects;
    removedOptions.categories = [];
    select.innerHTML = '<option value="">[any]</option>';
    Object.entries(lookupTables.categories || {}).forEach(([id, name]) => {
        if (projects.length && !projects.includes(categoryProject[id])) return;
        if (filterMode === 'advanced' && activeFilters.categories.includes(id)) return;
        const option = document.createElement('option');
        option.value = id;
        option.text = projects.length === 1 ? categoryShortName[id] : name;
        select.appendChild(option);
    });
    select.value = current;
    if (select.value !== current) select.value = '';
}

function populateFilters() {
    buildProjectTables();
    populateSelect('filter-project', lookupTables.projects);
    refreshCategoryOptions();
    populateSelect('filter-severity', lookupTables.severities);
    populateSelect('filter-author', lookupTables.users);
    populateSelect('filter-participator', lookupTables.users);
    populateSelect('filter-resolution', lookupTables.resolutions);
}

function populateSelect(selectId, options) {
    const select = document.getElementById(selectId);
    
    select.innerHTML = '';

    const anyOption = document.createElement('option');
    anyOption.value = '';
    anyOption.text = '[any]';
    select.appendChild(anyOption);
    
    Object.entries(options).forEach(([id, name]) => {
        const option = document.createElement('option');
        option.value = id;
        option.text = name;
        select.appendChild(option);
    });
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString();
}

function performSearch() {
    const searchTerm = activeFilters.searchText;
    const searchInDesc = activeFilters.searchInDesc;
    const searchInComments = activeFilters.searchInComments;

    if (searchTerm && (searchInDesc || searchInComments) && !bugTextLoaded) {
        document.getElementById('search-results').innerHTML = '<table cellspacing="1" class="width100"><tr class="row-2"><td class="center">Loading descriptions and comments...</td></tr></table>';
        loadBugText()
            .then(performSearch)
            .catch(error => {
                console.error('Error loading bug text:', error);
                document.getElementById('search-results').innerHTML = '<table cellspacing="1" class="width100"><tr class="row-2"><td class="center">Error loading descriptions and comments. Please try again.</td></tr></table>';
            });
        return;
    }

    const dateAddedMin = dayToMinutes(activeFilters.dateAddedMin, 0);
    const dateAddedMax = dayToMinutes(activeFilters.dateAddedMax, 1);
    const dateModifiedMin = dayToMinutes(activeFilters.dateModifiedMin, 0);
    const dateModifiedMax = dayToMinutes(activeFilters.dateModifiedMax, 1);

    const matchesText = searchTerm ? buildTextMatcher(searchTerm, activeFilters.useRegex) : null;
    if (searchTerm && !matchesText) {
        document.getElementById('search-results').innerHTML = '<table cellspacing="1" class="width100"><tr class="row-2"><td class="center">Invalid regular expression.</td></tr></table>';
        return;
    }
    
    const filteredBugs = bugData.filter(bug => {
        // Text search
        let matchesSearchTerm = true;
        if (searchTerm) {
            matchesSearchTerm = matchesText(bug.summary || '');
            
            if (!matchesSearchTerm && searchInDesc && bug.description) {
                matchesSearchTerm = matchesText(bug.description);
            }
            
            if (!matchesSearchTerm && searchInComments && bug.comments) {
                matchesSearchTerm = bug.comments.some(comment => 
                    matchesText(comment.text || '')
                );
            }
        }
        
        if (activeFilters.projects.length && !activeFilters.projects.includes(bug.project_id)) return false;

        // Category filter
        const matchesCategory = activeFilters.categories.length === 0 || 
                               activeFilters.categories.includes(bug.category_id.toString());
        
        // Severity filter
        const matchesSeverity = activeFilters.severities.length === 0 || 
                               activeFilters.severities.includes(bug.severity_id.toString());
        
        // Author filter
        const matchesAuthor = activeFilters.authors.length === 0 || 
                             activeFilters.authors.includes(bug.author_id.toString());
        
        // Resolution filter
        const matchesResolution = activeFilters.resolutions.length === 0 || 
                                 activeFilters.resolutions.includes(bug.resolution_id.toString());
        
        // Participator filter
        let matchesParticipator = activeFilters.participators.length === 0;
        if (!matchesParticipator) {
            // Check if the bug reporter is one of the selected participators
            if (activeFilters.participators.includes(bug.author_id.toString())) {
                matchesParticipator = true;
            } else {
                // Check if any comment author is one of the selected participators
                matchesParticipator = bug.participants.some(authorId =>
                    activeFilters.participators.includes(authorId.toString())
                );
            }
        }
        
        // Date filters (bug dates are minutes since DATE_EPOCH; max bounds include the end date)
        const matchesDateAdded =
            (dateAddedMin === null || bug.date_added >= dateAddedMin) &&
            (dateAddedMax === null || bug.date_added < dateAddedMax);
        const matchesDateModified =
            (dateModifiedMin === null || bug.date_modified >= dateModifiedMin) &&
            (dateModifiedMax === null || bug.date_modified < dateModifiedMax);
        
        return matchesSearchTerm && 
               matchesCategory && 
               matchesSeverity && 
               matchesAuthor && 
               matchesResolution && 
               matchesParticipator && 
               matchesDateAdded && 
               matchesDateModified;
    });

    displayResults(filteredBugs);
}

// Results are drawn as a stack of separate tables of CHUNK_ROWS rows. Each chunk sits in a block
// with content-visibility: auto, so the browser skips laying out chunks that are off-screen
// (it can't skip individual table rows). Fixed column widths keep the chunks' columns aligned,
// sized to fit the longest severity, author, status and resolution names. Inner borders and the
// stylesheet's div padding are removed so the stack looks like one table. Long unbroken words
// (paths, URLs) wrap inside their cell instead of spilling into the next column.
const CHUNK_ROWS = 500;
// The fixed columns take 855px; the minimum width keeps ~300px for Summary in narrow windows,
// which scroll sideways instead of squeezing Summary to nothing
const RESULT_TABLE_STYLE = 'table-layout: fixed; min-width: 1160px';
const ESTIMATED_ROW_HEIGHT_PX = 36;
const RESULT_COLUMNS = `
       <colgroup>
        <col>
        <col width="175">
        <col width="125">
        <col width="130">
        <col width="100">
        <col width="145">
        <col width="90">
        <col width="90">
       </colgroup>`;
// A bug's cells never change, so they're built once and reused by later searches
function resultRowsHtml(bugs, start, end) {
    let html = '';
    for (let index = start; index < end; index++) {
        const bug = bugs[index];
        if (!bug.rowCellsHtml) {
            bug.rowCellsHtml =
                `<td><a href="${bug.id}.html">${escapeHTML(bug.summary)}</a></td>` +
                `<td>${getCategoryName(bug.category_id)}</td>` +
                `<td>${getSeverityName(bug.severity_id)}</td>` +
                `<td>${getAuthorName(bug.author_id)}</td>` +
                `<td>${getStatusName(bug.status_id)}</td>` +
                `<td>${getResolutionName(bug.resolution_id)}</td>` +
                `<td class="small">${formatDateForDisplay(bug.date_added)}</td>` +
                `<td class="small">${formatDateForDisplay(bug.date_modified)}</td>`;
        }
        html += `<tr class="${index % 2 === 0 ? 'row-1' : 'row-2'}">${bug.rowCellsHtml}</tr>`;
    }
    return html;
}

function chunkTableHtml(bugs, start, end) {
    return `<table cellspacing="1" class="width100" style="${RESULT_TABLE_STYLE}; overflow-wrap: anywhere; border-top: 0; border-bottom: 0">${RESULT_COLUMNS}` +
        `<tbody>${resultRowsHtml(bugs, start, end)}</tbody></table>`;
}

function chunkBlockStyle(rows) {
    return `padding: 0; min-width: 1160px; content-visibility: auto; contain-intrinsic-size: auto ${rows * ESTIMATED_ROW_HEIGHT_PX}px`;
}

// Only the first chunk is built right away. The others start as empty
// placeholders of the estimated height and are filled in the background, one chunk per task,
// or immediately when one scrolls near the viewport.
let renderToken = 0;
let chunkObserver = null;

function displayAllResultsLazily(bugs, rowsContainer) {
    const token = renderToken;
    let html = '';
    for (let start = 0; start < bugs.length; start += CHUNK_ROWS) {
        const rows = Math.min(CHUNK_ROWS, bugs.length - start);
        html += `<div data-start="${start}" style="padding: 0; height: ${rows * ESTIMATED_ROW_HEIGHT_PX}px"></div>`;
    }
    rowsContainer.innerHTML = html;
    const placeholders = [...rowsContainer.children];

    const fill = block => {
        if (!block.dataset.start) return;
        const start = Number(block.dataset.start);
        const end = Math.min(start + CHUNK_ROWS, bugs.length);
        delete block.dataset.start;
        block.style.cssText = chunkBlockStyle(end - start);
        block.innerHTML = chunkTableHtml(bugs, start, end);
        chunkObserver.unobserve(block);
    };

    chunkObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => { if (entry.isIntersecting) fill(entry.target); });
    }, { rootMargin: '1000px 0px' });
    placeholders.forEach(block => chunkObserver.observe(block));

    fill(placeholders[0]);
    let next = 1;
    const fillNextInBackground = () => {
        if (token !== renderToken) return;
        while (next < placeholders.length && !placeholders[next].dataset.start) next++;
        if (next >= placeholders.length) return;
        fill(placeholders[next++]);
        setTimeout(fillNextInBackground);
    };
    setTimeout(fillNextInBackground);
}

function displayResults(bugs) {
    const resultsContainer = document.getElementById('search-results');
    renderToken++;
    if (chunkObserver) {
        chunkObserver.disconnect();
        chunkObserver = null;
    }

    if (bugs.length === 0) {
        resultsContainer.innerHTML = '<table cellspacing="1" class="width100"><tr class="row-2"><td class="center">No results found.</td></tr></table>';
        return;
    }
    
    resultsContainer.innerHTML = `
      <table cellspacing="1" class="width100" style="${RESULT_TABLE_STYLE}; border-bottom: 0">${RESULT_COLUMNS}
       <tr class="row-category">
        <td>Summary</td>
        <td>Category</td>
        <td>Severity</td>
        <td>Author</td>
        <td>Status</td>
        <td>Resolution</td>
        <td>Date Added</td>
        <td>Last Modified</td>
       </tr>
      </table>
      <div id="results-rows" style="padding: 0"></div>
      <table cellspacing="1" class="width100" style="${RESULT_TABLE_STYLE}; border-top: 0">
       <tr class="spacer" height="5">
        <td></td>
       </tr>
       <tr class="row-1">
        <td class="center">Found ${bugs.length} result(s).</td>
       </tr>
      </table>`;
    displayAllResultsLazily(bugs, document.getElementById('results-rows'));
}

// toLocaleString builds a new formatter on every call; reusing one is much faster
const displayDateFormat = new Intl.DateTimeFormat(undefined, {
    timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: '2-digit', second: '2-digit'
});

function formatDateForDisplay(minutes) {
    return displayDateFormat.format(DATE_EPOCH + minutes * 60000);
}

function escapeHTML(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function getCategoryName(id) { return lookupTables.categories[id] || 'Unknown'; }
function getSeverityName(id) { return lookupTables.severities[id] || 'Unknown'; }
function getAuthorName(id) { return lookupTables.users[id] || 'Unknown'; }
function getStatusName(id) { return lookupTables.statuses[id] || 'Unknown'; }
function getResolutionName(id) { return lookupTables.resolutions[id] || 'Unknown'; }