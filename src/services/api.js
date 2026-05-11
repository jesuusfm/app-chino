const API_BASE_URL = 'http://localhost:8000/api';

// Helper function to get current username from localStorage
const getCurrentUsername = () => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
        try {
            const user = JSON.parse(userStr);
            return user.username || 'default';
        } catch (e) {
            return 'default';
        }
    }
    return 'default';
};

export const learningAPI = {
    // Generic HTTP methods for collections and other endpoints
    async get(endpoint) {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (!response.ok) throw new Error(`GET ${endpoint} failed`);
        return response.json();
    },

    async post(endpoint, data) {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.detail || `POST ${endpoint} failed`);
        }
        return response.json();
    },

    async put(endpoint, data) {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.detail || `PUT ${endpoint} failed`);
        }
        return response.json();
    },

    async delete(endpoint) {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (!response.ok) throw new Error(`DELETE ${endpoint} failed`);
        return response.json();
    },

    // Get daily words (5 new + reviews)
    async getDailyWords() {
        const username = getCurrentUsername();
        const response = await fetch(`${API_BASE_URL}/daily-words?username=${username}`);
        if (!response.ok) throw new Error('Failed to fetch daily words');
        return response.json();
    },

    // Get all learned words for review (regardless of due date)
    async getAllLearnedWords() {
        const username = getCurrentUsername();
        const response = await fetch(`${API_BASE_URL}/all-learned?username=${username}`);
        if (!response.ok) throw new Error('Failed to fetch learned words');
        return response.json();
    },

    // Submit an attempt (quality 0-5)
    async submitAttempt(wordId, quality) {
        const username = getCurrentUsername();
        const response = await fetch(`${API_BASE_URL}/submit-attempt?username=${username}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ word_id: wordId, quality })
        });
        if (!response.ok) throw new Error('Failed to submit attempt');
        return response.json();
    },

    // Get user statistics
    async getStats() {
        const username = getCurrentUsername();
        const response = await fetch(`${API_BASE_URL}/stats?username=${username}`);
        if (!response.ok) throw new Error('Failed to fetch stats');
        return response.json();
    },

    // Get daily progress
    async getProgress() {
        const username = getCurrentUsername();
        const response = await fetch(`${API_BASE_URL}/progress?username=${username}`);
        if (!response.ok) throw new Error('Failed to fetch progress');
        return response.json();
    },

    // Add a word to learning (manually)
    async addWord(wordData) {
        const username = getCurrentUsername();
        const response = await fetch(`${API_BASE_URL}/add-word?username=${username}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(wordData)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.detail || 'Failed to add word';
            throw new Error(errorMessage);
        }

        return response.json();
    },

    // Reset progress (for testing)
    async resetProgress() {
        const username = getCurrentUsername();
        const response = await fetch(`${API_BASE_URL}/reset?username=${username}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to reset progress');
        return response.json();
    },

    // Get AI explanation for a word
    async getWordExplanation(hanzi) {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/word-explanation`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ hanzi })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.detail || 'Failed to get word explanation';
            throw new Error(errorMessage);
        }

        return response.json();
    },

    // Get user settings
    async getSettings() {
        const username = getCurrentUsername();
        const response = await fetch(`${API_BASE_URL}/settings?username=${username}`);
        if (!response.ok) throw new Error('Failed to fetch settings');
        return response.json();
    },

    // Update user settings
    async updateSettings(settings) {
        const username = getCurrentUsername();
        const response = await fetch(`${API_BASE_URL}/settings?username=${username}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(settings)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.detail || 'Failed to update settings';
            throw new Error(errorMessage);
        }

        return response.json();
    }
};

export const packagesAPI = {
    // Get all available packages
    async getPackages() {
        const response = await fetch('http://localhost:8000/api/packages');
        if (!response.ok) throw new Error('Failed to fetch packages');
        return response.json();
    },

    // Get user's active packages
    async getUserPackages() {
        const username = getCurrentUsername();
        const response = await fetch(`http://localhost:8000/api/user-packages/${username}`);
        if (!response.ok) throw new Error('Failed to fetch user packages');
        return response.json();
    },

    // Activate a package
    async activatePackage(packageId) {
        const username = getCurrentUsername();
        const response = await fetch(`http://localhost:8000/api/user-packages/${username}/activate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ package_id: packageId })
        });
        if (!response.ok) throw new Error('Failed to activate package');
        return response.json();
    },

    // Deactivate a package
    async deactivatePackage(packageId) {
        const username = getCurrentUsername();
        const response = await fetch(
            `http://localhost:8000/api/user-packages/${username}/deactivate/${packageId}`,
            { method: 'POST' }
        );
        if (!response.ok) throw new Error('Failed to deactivate package');
        return response.json();
    },

    // Get daily words for a specific package
    async getPackageDailyWords(packageId) {
        const username = getCurrentUsername();
        const response = await fetch(
            `http://localhost:8000/api/packages/${packageId}/daily-words/${username}`
        );
        if (!response.ok) throw new Error('Failed to fetch package daily words');
        return response.json();
    },

    // Learn a word from a package
    async learnWordFromPackage(packageId, wordIndex) {
        const username = getCurrentUsername();
        const response = await fetch(
            `http://localhost:8000/api/packages/${packageId}/learn-word/${username}?word_index=${wordIndex}`,
            { method: 'POST' }
        );

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.detail || 'Failed to learn word';
            throw new Error(errorMessage);
        }

        return response.json();
    },

    // NEW: Get daily session (5 new words x3 + 10 reviews)
    async getDailySession(packageId) {
        const username = getCurrentUsername();
        const response = await fetch(
            `http://localhost:8000/api/packages/${packageId}/daily-session/${username}`
        );
        if (!response.ok) throw new Error('Failed to fetch daily session');
        return response.json();
    },

    // NEW: Mark word as already known
    async markWordAsKnown(packageId, wordData) {
        const username = getCurrentUsername();
        const response = await fetch(
            `http://localhost:8000/api/packages/${packageId}/mark-known/${username}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(wordData)
            }
        );
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.detail || 'Failed to mark word as known';
            throw new Error(errorMessage);
        }
        return response.json();
    },

    // NEW: Submit word review with enhanced tracking
    async submitWordReview(packageId, wordId, quality) {
        const username = getCurrentUsername();
        const response = await fetch(
            `http://localhost:8000/api/packages/${packageId}/submit-review/${username}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ word_id: wordId, quality })
            }
        );
        if (!response.ok) throw new Error('Failed to submit review');
        return response.json();
    }
};
