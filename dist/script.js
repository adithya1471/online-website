// Configuration
const API_BASE_URL = '/api'; // This will be rewritten to /.netlify/functions/ by Netlify

// DOM Elements
const uploadForm = document.getElementById('uploadForm');
const imageInput = document.getElementById('imageInput');
const fileDisplay = document.getElementById('fileDisplay');
const imagePreview = document.getElementById('imagePreview');
const previewImg = document.getElementById('previewImg');
const removeImageBtn = document.getElementById('removeImage');
const submitBtn = document.getElementById('submitBtn');
const loadingDiv = document.getElementById('loadingDiv');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');
const successMessage = document.getElementById('successMessage');
const successText = document.getElementById('successText');
const resultsDiv = document.getElementById('resultsDiv');
const predictedClass = document.getElementById('predictedClass');
const confidenceLevel = document.getElementById('confidenceLevel');
const analyzeAnotherBtn = document.getElementById('analyzeAnother');

// Utility Functions
function showError(message) {
    errorText.textContent = message;
    errorMessage.style.display = 'block';
    successMessage.style.display = 'none';
    setTimeout(() => {
        errorMessage.style.display = 'none';
    }, 5000);
}

function showSuccess(message) {
    successText.textContent = message;
    successMessage.style.display = 'block';
    errorMessage.style.display = 'none';
    setTimeout(() => {
        successMessage.style.display = 'none';
    }, 3000);
}

function showLoading() {
    loadingDiv.style.display = 'block';
    submitBtn.disabled = true;
    resultsDiv.style.display = 'none';
}

function hideLoading() {
    loadingDiv.style.display = 'none';
    submitBtn.disabled = false;
}

function showResults(prediction, confidence) {
    predictedClass.textContent = prediction;
    confidenceLevel.textContent = `${confidence}%`;
    resultsDiv.style.display = 'block';
}

function resetForm() {
    uploadForm.reset();
    imagePreview.style.display = 'none';
    resultsDiv.style.display = 'none';
    errorMessage.style.display = 'none';
    successMessage.style.display = 'none';
}

// Convert file to base64
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

// Event Listeners
imageInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        // Validate file type
        if (!file.type.startsWith('image/')) {
            showError('Please select a valid image file.');
            return;
        }

        // Validate file size (10MB limit)
        if (file.size > 10 * 1024 * 1024) {
            showError('File size must be less than 10MB.');
            return;
        }

        // Show preview
        const reader = new FileReader();
        reader.onload = function(e) {
            previewImg.src = e.target.result;
            imagePreview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
});

removeImageBtn.addEventListener('click', function() {
    imageInput.value = '';
    imagePreview.style.display = 'none';
});

analyzeAnotherBtn.addEventListener('click', function() {
    resetForm();
});

// Form submission
uploadForm.addEventListener('submit', async function(e) {
    e.preventDefault();

    const file = imageInput.files[0];
    if (!file) {
        showError('Please select an image file.');
        return;
    }

    try {
        showLoading();

        // Convert image to base64
        const base64Image = await fileToBase64(file);

        // Make API call to Netlify Function
        const response = await fetch(`${API_BASE_URL}/predict`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                image: base64Image
            })
        });

        const result = await response.json();

        if (response.ok) {
            showResults(result.predicted_class, result.confidence);
            showSuccess('Image analyzed successfully!');
        } else {
            throw new Error(result.error || 'An error occurred during analysis.');
        }

    } catch (error) {
        console.error('Error:', error);
        showError(error.message || 'Failed to analyze image. Please try again.');
    } finally {
        hideLoading();
    }
});

// Drag and drop functionality
fileDisplay.addEventListener('dragover', function(e) {
    e.preventDefault();
    fileDisplay.classList.add('drag-over');
});

fileDisplay.addEventListener('dragleave', function(e) {
    e.preventDefault();
    fileDisplay.classList.remove('drag-over');
});

fileDisplay.addEventListener('drop', function(e) {
    e.preventDefault();
    fileDisplay.classList.remove('drag-over');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        imageInput.files = files;
        imageInput.dispatchEvent(new Event('change'));
    }
});

fileDisplay.addEventListener('click', function() {
    imageInput.click();
});