//script.js

// DOM Elements
const topicInput = document.getElementById('topicInput');
const researchBtn = document.getElementById('researchBtn');
const loadingIndicator = document.getElementById('loadingIndicator');
const resultsSection = document.getElementById('resultsSection');
const errorSection = document.getElementById('errorSection');
const resultTopic = document.getElementById('resultTopic');
const overviewText = document.getElementById('overviewText');
const backgroundText = document.getElementById('backgroundText');
const futureScopeText = document.getElementById('futureScopeText');
const newResearchBtn = document.getElementById('newResearchBtn');
const errorMessage = document.getElementById('errorMessage');
const retryBtn = document.getElementById('retryBtn');
const backendStatus = document.getElementById('backendStatus');
const backendStatusText = document.getElementById('backendStatusText');
const exampleTags = document.querySelectorAll('.example-tag');
const exportResearchBtn = document.getElementById('exportResearchBtn');
const sourcesBtn = document.getElementById('sourcesBtn');
const sourcesPanel = document.getElementById('sourcesPanel');
const sourcesOverlay = document.getElementById('sourcesOverlay');
const closeSourcesBtn = document.getElementById('closeSourcesBtn');
const sourcesList = document.getElementById('sourcesList');
const autocompleteContainer = document.getElementById('autocompleteContainer');
const autocompleteList = document.getElementById('autocompleteList');

// Variables for autocomplete
let previousTopics = [];
let currentFocus = -1;

// Variable to store current sources data
let currentSources = [];

// Section DOM elements
const overviewCard = document.getElementById('overviewCard');
const backgroundCard = document.getElementById('backgroundCard');
const howItWorksCard = document.getElementById('howItWorksCard');
const applicationsCard = document.getElementById('applicationsCard');
const prosCard = document.getElementById('prosCard');
const limitationsCard = document.getElementById('limitationsCard');
const futureScopeCard = document.getElementById('futureScopeCard');
const keyTakeawaysCard = document.getElementById('keyTakeawaysCard');

// List DOM elements
const howItWorksList = document.getElementById('howItWorksList');
const applicationsList = document.getElementById('applicationsList');
const prosList = document.getElementById('prosList');
const limitationsList = document.getElementById('limitationsList');
const keyTakeawaysList = document.getElementById('keyTakeawaysList');

// API Configuration
const API_BASE_URL = 'http://127.0.0.1:8000';
const RESEARCH_ENDPOINT = '/research';

// Initialize the app
document.addEventListener('DOMContentLoaded', function () {
  checkBackendConnection();

  // Load previous topics from storage
  loadPreviousTopics();

  researchBtn.addEventListener('click', startResearch);
  newResearchBtn.addEventListener('click', resetApp);
  retryBtn.addEventListener('click', checkBackendConnection);
  exportResearchBtn.addEventListener('click', exportResearch);

    if (sourcesBtn) {
    sourcesBtn.addEventListener('click', openSourcesPanel);
  }
  
  if (closeSourcesBtn) {
    closeSourcesBtn.addEventListener('click', closeSourcesPanel);
  }
  
  if (sourcesOverlay) {
    sourcesOverlay.addEventListener('click', closeSourcesPanel);
  }

  initializeCopyButtons();

  // Autocomplete event listeners
  topicInput.addEventListener('input', function(e) {
    showAutocompleteSuggestions(e.target.value);
  });

  topicInput.addEventListener('keydown', handleAutocompleteKeydown);
  
  // Hide autocomplete when clicking outside
  document.addEventListener('click', function(e) {
    if (!topicInput.contains(e.target) && !autocompleteContainer.contains(e.target)) {
      hideAutocomplete();
    }
  });
  
  // Hide autocomplete when input becomes empty
  topicInput.addEventListener('blur', function() {
    setTimeout(() => {
      if (topicInput.value.trim() === '') {
        hideAutocomplete();
      }
    }, 200);
  });

  topicInput.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') startResearch();
  });

  exampleTags.forEach(tag => {
    tag.addEventListener('click', function () {
      topicInput.value = this.textContent;
      startResearch();
    });
  });
});

// Check backend
async function checkBackendConnection() {
  try {
    backendStatusText.textContent = 'Backend: Checking...';
    backendStatus.className = 'status-dot';

    const response = await fetch(`${API_BASE_URL}/health`);

    if (response.ok) {
      backendStatus.className = 'status-dot connected';
      backendStatusText.textContent = 'Backend: Connected';
      console.log('Backend connection successful');
    } else {
      throw new Error('Backend returned error status');
    }

  } catch (error) {
    console.error('Backend connection failed:', error);
    backendStatus.className = 'status-dot';
    backendStatusText.textContent = 'Backend: Not Connected';
  }
}

// Load previous topics from localStorage
function loadPreviousTopics() {
  const stored = localStorage.getItem('previous_topics');
  if (stored) {
    try {
      previousTopics = JSON.parse(stored);
    } catch (e) {
      console.error('Failed to parse stored topics:', e);
      previousTopics = [];
    }
  } else {
    previousTopics = [];
  }
}

// Save topic to localStorage
function saveTopicToStorage(topic) {
  if (!topic || topic.trim() === '') return;
  
  // Remove duplicates
  const cleanedTopic = topic.trim();
  previousTopics = previousTopics.filter(t => t !== cleanedTopic);
  
  // Add to beginning of array (most recent first)
  previousTopics.unshift(cleanedTopic);
  
  // Keep only last 20 topics to prevent localStorage from growing too large
  if (previousTopics.length > 20) {
    previousTopics = previousTopics.slice(0, 20);
  }
  
  localStorage.setItem('previous_topics', JSON.stringify(previousTopics));
}

// Filter and display autocomplete suggestions
function showAutocompleteSuggestions(inputValue) {
  const searchTerm = inputValue.trim().toLowerCase();
  
  if (!searchTerm) {
    hideAutocomplete();
    return;
  }
  
  // Filter topics that match the search term
  const filtered = previousTopics.filter(topic => 
    topic.toLowerCase().includes(searchTerm) && topic !== inputValue
  );
  
  if (filtered.length === 0) {
    hideAutocomplete();
    return;
  }
  
  // Clear and populate list
  autocompleteList.innerHTML = '';
  filtered.forEach((topic, index) => {
    const li = document.createElement('li');
    li.className = 'autocomplete-item';
    li.textContent = topic;
    li.setAttribute('data-index', index);
    li.addEventListener('click', () => {
      selectAutocompleteItem(topic);
    });
    autocompleteList.appendChild(li);
  });
  
  autocompleteContainer.classList.remove('hidden');
  currentFocus = -1;
}

// Hide autocomplete dropdown
function hideAutocomplete() {
  autocompleteContainer.classList.add('hidden');
  currentFocus = -1;
}

// Select an item from autocomplete
function selectAutocompleteItem(topic) {
  topicInput.value = topic;
  hideAutocomplete();
  topicInput.focus();
}

// Handle keyboard navigation for autocomplete
function handleAutocompleteKeydown(e) {
  if (!autocompleteContainer.classList.contains('hidden')) {
    const items = document.querySelectorAll('.autocomplete-item');
    
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      currentFocus++;
      if (currentFocus >= items.length) currentFocus = 0;
      updateActiveItem(items);
    } 
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      currentFocus--;
      if (currentFocus < 0) currentFocus = items.length - 1;
      updateActiveItem(items);
    }
    else if (e.key === 'Enter' && currentFocus >= 0 && items[currentFocus]) {
      e.preventDefault();
      selectAutocompleteItem(items[currentFocus].textContent);
    }
    else if (e.key === 'Escape') {
      hideAutocomplete();
    }
  }
}

// Update active item styling for keyboard navigation
function updateActiveItem(items) {
  items.forEach((item, index) => {
    if (index === currentFocus) {
      item.classList.add('active');
      item.scrollIntoView({ block: 'nearest' });
    } else {
      item.classList.remove('active');
    }
  });
}

// Start research
function startResearch() {
  const topic = topicInput.value.trim();

  if (!topic) {
    alert('Please enter a research topic');
    topicInput.focus();
    return;
  }

  loadingIndicator.classList.remove('hidden');
  resultsSection.classList.add('hidden');
  errorSection.classList.add('hidden');

  researchBtn.disabled = true;
  researchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Researching...';

  callResearchAPI(topic);
}

// Call FastAPI backend
async function callResearchAPI(topic) {
  try {
    const response = await fetch(`${API_BASE_URL}${RESEARCH_ENDPOINT}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: topic })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();
    displayResults(data);

  } catch (error) {
    console.error('Error calling research API:', error);
    showError('Failed to connect to research service. Make sure the FastAPI backend is running on http://127.0.0.1:8000');
  } finally {
    researchBtn.disabled = false;
    researchBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Start Research';
  }
}

// Display results
function displayResults(data) {
  loadingIndicator.classList.add('hidden');

  resultTopic.textContent = `Topic: ${data.topic}`;

  clearAllSections();

  populateSection(overviewCard, overviewText, data.result.overview);
  populateSection(backgroundCard, backgroundText, data.result.background);
  populateListSection(howItWorksCard, howItWorksList, data.result.how_it_works);
  populateListSection(applicationsCard, applicationsList, data.result.applications);
  populateListSection(prosCard, prosList, data.result.pros);
  populateListSection(limitationsCard, limitationsList, data.result.limitations);
  populateSection(futureScopeCard, futureScopeText, data.result.future_scope);
  populateListSection(keyTakeawaysCard, keyTakeawaysList, data.result.key_takeaways);

  // Store and populate sources if they exist
  if (data.result.sources) {
    currentSources = data.result.sources;
    populateSources(currentSources);
  } else {
    currentSources = [];
    populateSources([]);
  }

  // Save the researched topic to localStorage
  saveTopicToStorage(data.topic);

  resultsSection.classList.remove('hidden');

  initializeCopyButtons();

  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function populateSection(cardElement, textElement, content) {
    if (content && content.trim() !== '') {
        textElement.textContent = content;
        cardElement.classList.remove('hidden');
    } else {
        cardElement.classList.add('hidden');
    }
}

function populateListSection(cardElement, listElement, items) {
    if (items && items.length > 0) {
        listElement.innerHTML = '';

        items.forEach(item => {
            if (item && item.trim() !== '') {
                const li = document.createElement('li');
                li.textContent = item;
                listElement.appendChild(li);
            }
        });

        if (listElement.children.length > 0) {
            cardElement.classList.remove('hidden');
        } else {
            cardElement.classList.add('hidden');
        }
    } else {
        cardElement.classList.add('hidden');
    }
}

function clearAllSections() {
    overviewText.textContent = '';
    backgroundText.textContent = '';
    futureScopeText.textContent = '';

    howItWorksList.innerHTML = '';
    applicationsList.innerHTML = '';
    prosList.innerHTML = '';
    limitationsList.innerHTML = '';
    keyTakeawaysList.innerHTML = '';
}

// Collect all research content into a formatted string for export
function collectResearchContent() {
  const topic = resultTopic.textContent.replace('Topic: ', '');
  
  let content = `# Research Report: ${topic}\n\n`;
  
  // Overview
  const overview = overviewText.textContent;
  if (overview && overview.trim() !== '') {
    content += `## Overview\n${overview}\n\n`;
  }
  
  // Background
  const background = backgroundText.textContent;
  if (background && background.trim() !== '') {
    content += `## Background\n${background}\n\n`;
  }
  
  // How It Works
  const howItWorksItems = Array.from(howItWorksList.children).map(li => li.textContent);
  if (howItWorksItems.length > 0) {
    content += `## How It Works\n${howItWorksItems.map(item => `• ${item}`).join('\n')}\n\n`;
  }
  
  // Applications
  const applicationsItems = Array.from(applicationsList.children).map(li => li.textContent);
  if (applicationsItems.length > 0) {
    content += `## Applications\n${applicationsItems.map(item => `• ${item}`).join('\n')}\n\n`;
  }
  
  // Advantages
  const prosItems = Array.from(prosList.children).map(li => li.textContent);
  if (prosItems.length > 0) {
    content += `## Advantages\n${prosItems.map(item => `• ${item}`).join('\n')}\n\n`;
  }
  
  // Limitations
  const limitationsItems = Array.from(limitationsList.children).map(li => li.textContent);
  if (limitationsItems.length > 0) {
    content += `## Limitations\n${limitationsItems.map(item => `• ${item}`).join('\n')}\n\n`;
  }
  
  // Future Scope
  const futureScope = futureScopeText.textContent;
  if (futureScope && futureScope.trim() !== '') {
    content += `## Future Scope\n${futureScope}\n\n`;
  }
  
  // Key Takeaways
  const keyTakeawaysItems = Array.from(keyTakeawaysList.children).map(li => li.textContent);
  if (keyTakeawaysItems.length > 0) {
    content += `## Key Takeaways\n${keyTakeawaysItems.map(item => `• ${item}`).join('\n')}\n\n`;
  }
  
  return { topic, content };
}

// Export research to Word document
async function exportResearch() {
  // Check if there's any research content to export
  if (resultsSection.classList.contains('hidden')) {
    alert('No research results to export. Please research a topic first.');
    return;
  }
  
  try {
    // Show loading state on button
    const originalButtonHTML = exportResearchBtn.innerHTML;
    exportResearchBtn.disabled = true;
    exportResearchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Exporting...';
    
    // Collect research content
    const { topic, content } = collectResearchContent();
    
    // Call export endpoint
    const response = await fetch(`${API_BASE_URL}/export-docx`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, content })
    });
    
    if (!response.ok) {
      throw new Error(`Export failed with status: ${response.status}`);
    }
    
    // Get the file blob
    const blob = await response.blob();
    
    // Create download link
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${topic.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_research.docx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    // Show success feedback (optional)
    exportResearchBtn.innerHTML = '<i class="fas fa-check"></i> Exported!';
    setTimeout(() => {
      exportResearchBtn.innerHTML = originalButtonHTML;
    }, 2000);
    
  } catch (error) {
    console.error('Export failed:', error);
    alert('Failed to export research. Please make sure the backend is running and try again.');
    
    // Reset button
    exportResearchBtn.innerHTML = originalButtonHTML;
  } finally {
    exportResearchBtn.disabled = false;
  }
}

function showError(message) {
    loadingIndicator.classList.add('hidden');
    errorMessage.textContent = message;
    errorSection.classList.remove('hidden');

    errorSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetApp() {
    topicInput.value = '';
    resultsSection.classList.add('hidden');
    errorSection.classList.add('hidden');
    loadingIndicator.classList.add('hidden');
    topicInput.focus();

    // Hide autocomplete dropdown
    hideAutocomplete();

    // Close sources panel if open
    closeSourcesPanel();
    
    // Reset export button if needed (optional)
    if (exportResearchBtn) {
        exportResearchBtn.innerHTML = originalButtonHTML;
        exportResearchBtn.disabled = false;
    }
}

// Copy card content to clipboard
async function copyCardContent(cardType, buttonElement) {
  let contentToCopy = '';
  let cardTitle = '';
  
  // Determine which card and collect its content
  switch(cardType) {
    case 'overview':
      cardTitle = 'Overview';
      contentToCopy = overviewText.textContent;
      break;
      
    case 'background':
      cardTitle = 'Background';
      contentToCopy = backgroundText.textContent;
      break;
      
    case 'how-it-works':
      cardTitle = 'How It Works';
      const howItWorksItems = Array.from(howItWorksList.children).map(li => `• ${li.textContent}`);
      contentToCopy = howItWorksItems.join('\n');
      break;
      
    case 'applications':
      cardTitle = 'Applications';
      const applicationsItems = Array.from(applicationsList.children).map(li => `• ${li.textContent}`);
      contentToCopy = applicationsItems.join('\n');
      break;
      
    case 'pros':
      cardTitle = 'Advantages';
      const prosItems = Array.from(prosList.children).map(li => `• ${li.textContent}`);
      contentToCopy = prosItems.join('\n');
      break;
      
    case 'limitations':
      cardTitle = 'Limitations';
      const limitationsItems = Array.from(limitationsList.children).map(li => `• ${li.textContent}`);
      contentToCopy = limitationsItems.join('\n');
      break;
      
    case 'future-scope':
      cardTitle = 'Future Scope';
      contentToCopy = futureScopeText.textContent;
      break;
      
    case 'key-takeaways':
      cardTitle = 'Key Takeaways';
      const keyTakeawaysItems = Array.from(keyTakeawaysList.children).map(li => `• ${li.textContent}`);
      contentToCopy = keyTakeawaysItems.join('\n');
      break;
      
    default:
      return;
  }
  
  // Check if there's content to copy
  if (!contentToCopy || contentToCopy.trim() === '') {
    alert(`No content available in the ${cardTitle} section.`);
    return;
  }
  
  // Format the content with title
  const formattedContent = `${cardTitle}\n${'='.repeat(cardTitle.length)}\n\n${contentToCopy}`;
  
  try {
    await navigator.clipboard.writeText(formattedContent);
    
    // Visual feedback
    const originalHTML = buttonElement.innerHTML;
    buttonElement.classList.add('copied');
    buttonElement.innerHTML = '<i class="fas fa-check"></i><span class="btn-text">Copied!</span>';
    
    // Reset after 2 seconds
    setTimeout(() => {
      buttonElement.classList.remove('copied');
      buttonElement.innerHTML = originalHTML;
    }, 2000);
    
  } catch (err) {
    console.error('Failed to copy:', err);
    alert('Failed to copy to clipboard. Please try again.');
  }
}

// Initialize copy buttons for all cards
function initializeCopyButtons() {
  const copyButtons = document.querySelectorAll('.copy-card-btn');
  
  copyButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const cardType = button.getAttribute('data-card');
      copyCardContent(cardType, button);
    });
  });
}

// Sources Panel Functions
function openSourcesPanel() {
  sourcesPanel.classList.add('open');
  sourcesOverlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden'; // Prevent scrolling when panel is open
}

function closeSourcesPanel() {
  sourcesPanel.classList.remove('open');
  sourcesOverlay.classList.add('hidden');
  document.body.style.overflow = ''; // Restore scrolling
}

// Populate sources in the panel
function populateSources(sources) {
  if (!sourcesList) return;
  
  if (!sources || sources.length === 0) {
    // Show empty state
    sourcesList.innerHTML = `
      <div class="empty-sources">
        <i class="fas fa-book-open"></i>
        <p>No sources available for this research topic.</p>
      </div>
    `;
    return;
  }
  
  // Clear and populate sources
  sourcesList.innerHTML = '';
  
  sources.forEach((source, index) => {
    const sourceItem = document.createElement('div');
    sourceItem.className = 'source-item';
    sourceItem.style.animationDelay = `${index * 0.05}s`;
    
    const sourceLink = document.createElement('a');
    sourceLink.href = source;
    sourceLink.target = '_blank';
    sourceLink.rel = 'noopener noreferrer';
    sourceLink.className = 'source-link';
    
    sourceLink.innerHTML = `
      <i class="fas fa-external-link-alt"></i>
      <span class="source-url">${source}</span>
    `;
    
    sourceItem.appendChild(sourceLink);
    sourcesList.appendChild(sourceItem);
  });
}

