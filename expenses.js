class ExpenseManager {
    constructor() {
        this.storageKey = 'expenses';
        this.expenses = this.loadFromStorage();
    }

    createExpense(data = {}) {
        const expense = {
            id: Date.now().toString(),
            amount: data.amount || null,
            currency: data.currency || 'USD',
            date: data.date || null,
            category: data.category || null,
            eventId: data.eventId || null,
            notes: data.notes || '',
            receiptAttached: data.receiptAttached || false,
            status: 'draft',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        return expense;
    }

    submitExpense(expense) {
        const submitted = { ...expense, status: 'submitted', updatedAt: new Date().toISOString() };
        this.expenses.push(submitted);
        this.saveToStorage();
        return submitted;
    }

    getAllExpenses() {
        return [...this.expenses];
    }

    getExpensesByEvent(eventId) {
        return this.expenses.filter(e => e.eventId === eventId);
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
            localStorage.setItem(this.storageKey, JSON.stringify(this.expenses));
        } catch (e) {
            console.error('Failed to save expenses:', e);
        }
    }

    getTotalSubmitted() {
        return this.expenses
            .filter(e => e.status === 'submitted')
            .reduce((sum, e) => sum + (e.amount || 0), 0);
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ExpenseManager;
}
