class EventManager {
    constructor() {
        this.storageKey = 'expense_events';
        this.events = this.loadFromStorage();
    }

    createEvent(data = {}) {
        const event = {
            id: Date.now().toString(),
            name: data.name || 'Untitled Event',
            date: data.date || null,
            location: data.location || null,
            createdAt: new Date().toISOString()
        };
        this.events.push(event);
        this.saveToStorage();
        return event;
    }

    getAllEvents() {
        return [...this.events];
    }

    getEventById(id) {
        return this.events.find(e => e.id === id) || null;
    }

    loadFromStorage() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            return [];
        }
    }

    saveToStorage() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.events));
        } catch (e) {
            console.error('Failed to save events:', e);
        }
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EventManager;
}
