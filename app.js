// Expense Reimbursement App
class ExpenseApp {
    constructor() {
        this.chats = this.loadChats();
        this.currentChatId = null;
        this.isLoading = false;
        this.currentDraft = null; // live draft expense object
        this.currentPanel = null; // 'draft' | 'history' | 'events'

        this.els = {
            chatArea: document.getElementById('chatArea'),
            chatMessages: document.getElementById('chatMessages'),
            chatInput: document.getElementById('chatInput'),
            sendBtn: document.getElementById('sendBtn'),
            chatList: document.getElementById('chatList'),
            emptyState: document.getElementById('emptyState'),
            rightPanel: document.getElementById('rightPanel'),
            panelContent: document.getElementById('panelContent'),
            draftPanelBtn: document.getElementById('draftPanelBtn'),
            historyPanelBtn: document.getElementById('historyPanelBtn'),
            eventsPanelBtn: document.getElementById('eventsPanelBtn'),
        };

        window.expenseManager = new ExpenseManager();
        window.eventManager = new EventManager();

        this.init();
    }

    init() {
        this.renderChatList();

        if (this.chats.length === 0) {
            this.createNewChat();
        } else {
            this.loadChat(this.chats[0].id);
        }

        document.getElementById('newChatBtn').addEventListener('click', () => this.createNewChat());

        this.els.sendBtn.addEventListener('click', () => this.sendMessage());
        this.els.chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        this.els.chatInput.addEventListener('input', () => {
            this.els.chatInput.style.height = 'auto';
            this.els.chatInput.style.height = Math.min(this.els.chatInput.scrollHeight, 120) + 'px';
            this.els.sendBtn.disabled = !this.els.chatInput.value.trim() || this.isLoading;
        });
    }

    // ── Chat Management ──

    loadChats() {
        try {
            return JSON.parse(localStorage.getItem('expense_chats') || '[]');
        } catch { return []; }
    }

    saveChats() {
        localStorage.setItem('expense_chats', JSON.stringify(this.chats));
    }

    createNewChat() {
        this.currentDraft = null;
        const chat = {
            id: Date.now().toString(),
            title: 'New Expense',
            messages: [],
            createdAt: new Date().toISOString()
        };
        this.chats.unshift(chat);
        this.saveChats();
        this.renderChatList();
        this.loadChat(chat.id);
    }

    loadChat(chatId) {
        this.currentChatId = chatId;
        const chat = this.chats.find(c => c.id === chatId);
        if (!chat) return;

        this.els.chatMessages.innerHTML = '';
        this.els.emptyState?.remove();

        if (chat.messages.length === 0) {
            this.showEmptyState();
        } else {
            chat.messages.forEach(m => {
                if (m.role !== 'system') this.renderMessage(m.role, m.content);
            });
        }

        // Restore draft from chat if it exists
        this.currentDraft = chat.draft || null;
        this.renderChatList();
        this.scrollToBottom();
    }

    renderChatList() {
        this.els.chatList.innerHTML = '';
        this.chats.forEach(chat => {
            const item = document.createElement('div');
            item.className = `chat-list-item${chat.id === this.currentChatId ? ' active' : ''}`;
            item.textContent = chat.title;
            item.onclick = () => this.loadChat(chat.id);
            this.els.chatList.appendChild(item);
        });
    }

    getCurrentChat() {
        return this.chats.find(c => c.id === this.currentChatId);
    }

    showEmptyState() {
        const empty = document.createElement('div');
        empty.className = 'empty-chat-state';
        empty.id = 'emptyState';
        empty.innerHTML = `
            <div class="empty-chat-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75"/>
                </svg>
            </div>
            <div class="empty-chat-title">Submit an expense</div>
            <div class="empty-chat-subtitle">Describe what you spent and I'll fill in the details. Or try one of these:</div>
            <div class="empty-chat-prompts">
                <button class="empty-chat-prompt" onclick="app.usePrompt(this)">I had a client dinner at Nobu last night for $340</button>
                <button class="empty-chat-prompt" onclick="app.usePrompt(this)">Uber to JFK for the Chicago offsite, $67</button>
                <button class="empty-chat-prompt" onclick="app.usePrompt(this)">Bought office supplies at Staples for $48.50</button>
            </div>
        `;
        this.els.chatMessages.appendChild(empty);
    }

    usePrompt(btn) {
        this.els.chatInput.value = btn.textContent;
        this.els.chatInput.dispatchEvent(new Event('input'));
        this.sendMessage();
    }

    // ── Messaging ──

    async sendMessage() {
        if (this.isLoading) return;
        const message = this.els.chatInput.value.trim();
        if (!message) return;

        const chat = this.getCurrentChat();
        if (!chat) return;

        // Remove empty state
        document.getElementById('emptyState')?.remove();

        this.isLoading = true;
        this.els.sendBtn.disabled = true;
        this.els.chatInput.value = '';
        this.els.chatInput.style.height = 'auto';

        // Add user message
        chat.messages.push({ role: 'user', content: message });
        this.renderMessage('user', message);

        // Update title on first message
        if (chat.messages.filter(m => m.role === 'user').length === 1) {
            chat.title = message.length > 40 ? message.slice(0, 40) + '…' : message;
            this.renderChatList();
        }

        this.saveChats();

        // Show typing indicator
        const typingEl = this.showTyping();

        try {
            const systemPrompt = this.buildSystemPrompt();
            const apiMessages = chat.messages
                .filter(m => m.role !== 'system')
                .map(m => ({ role: m.role, content: m.content }));

            const properMessages = [
                { role: 'user', content: systemPrompt },
                { role: 'assistant', content: "Understood. I'll help you submit expenses." },
                ...apiMessages
            ];

            const assistantText = await this.streamChat(properMessages, typingEl);

            // Process signals
            let displayText = assistantText;

            // EXPENSE_DRAFT
            const draftMatch = assistantText.match(/EXPENSE_DRAFT:\s*(\{[\s\S]*?\})/);
            if (draftMatch) {
                try {
                    const draftData = JSON.parse(draftMatch[1]);
                    this.applyDraft(draftData);
                    displayText = displayText.replace(/EXPENSE_DRAFT:[\s\S]*$/, '').trim();
                } catch (e) { console.error('EXPENSE_DRAFT parse error', e); }
            }

            // EVENT_CREATE
            const eventMatch = assistantText.match(/EVENT_CREATE:\s*(\{[\s\S]*?\})/);
            if (eventMatch) {
                try {
                    const eventData = JSON.parse(eventMatch[1]);
                    const newEvent = window.eventManager.createEvent(eventData);
                    if (this.currentDraft) this.currentDraft.eventId = newEvent.id;
                    displayText = displayText.replace(/EVENT_CREATE:[\s\S]*$/, '').trim();
                    this.refreshPanelIfOpen();
                } catch (e) { console.error('EVENT_CREATE parse error', e); }
            }

            // Save assistant message (cleaned)
            chat.messages.push({ role: 'assistant', content: displayText });
            chat.draft = this.currentDraft;
            this.saveChats();

        } catch (err) {
            typingEl.remove();
            this.renderMessage('assistant', 'Sorry, something went wrong. Please try again.');
        } finally {
            this.isLoading = false;
            this.els.sendBtn.disabled = !this.els.chatInput.value.trim();
        }
    }

    async streamChat(messages, typingEl) {
        const apiUrl = window.location.hostname === 'localhost'
            ? 'http://localhost:3002/api/chat'
            : '/api/chat';

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages, model: 'claude-sonnet-4-6' })
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        // Replace typing indicator with real message bubble
        typingEl.remove();
        const msgEl = this.renderMessage('assistant', '');
        const bubble = msgEl.querySelector('.message-bubble');

        let fullText = '';
        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value);
            const lines = chunk.split('\n');
            for (const line of lines) {
                if (!line.startsWith('data: ')) continue;
                try {
                    const data = JSON.parse(line.slice(6));
                    if (data.type === 'text') {
                        fullText += data.content;
                        bubble.innerHTML = this.formatText(fullText);
                        this.scrollToBottom();
                    }
                } catch {}
            }
        }

        return fullText;
    }

    buildSystemPrompt() {
        const events = window.eventManager.getAllEvents();
        const eventsStr = events.length > 0
            ? events.map(e => `- "${e.name}" (id: ${e.id}${e.date ? ', date: ' + e.date : ''}${e.location ? ', location: ' + e.location : ''})`).join('\n')
            : 'No events yet.';

        const draftStr = this.currentDraft
            ? `Current draft: amount=$${this.currentDraft.amount || 'unset'}, category=${this.currentDraft.category || 'unset'}, date=${this.currentDraft.date || 'unset'}, notes=${this.currentDraft.notes || 'none'}`
            : 'No draft in progress.';

        return `You are a friendly expense reimbursement assistant. Help users submit expense reports by extracting details from natural descriptions.

${draftStr}

Known events (for linking expenses):
${eventsStr}

Today's date: ${new Date().toISOString().split('T')[0]}

When the user describes an expense, extract the details and include EXPENSE_DRAFT at the END of your response (after your message):

EXPENSE_DRAFT: {"amount": number, "currency": "USD", "date": "YYYY-MM-DD", "category": "category", "eventId": "id or null", "notes": "concise description"}

Categories (use exactly): "Meals & Entertainment", "Travel", "Accommodation", "Software & Subscriptions", "Office Supplies", "Other"

Examples:
- "client dinner at Nobu for $340 last Tuesday" → EXPENSE_DRAFT: {"amount": 340, "currency": "USD", "date": "2026-02-25", "category": "Meals & Entertainment", "eventId": null, "notes": "Client dinner at Nobu"}
- "Uber to JFK $67 for Chicago offsite" → EXPENSE_DRAFT: {"amount": 67, "currency": "USD", "date": "${new Date().toISOString().split('T')[0]}", "category": "Travel", "eventId": null, "notes": "Uber to JFK airport"}
- "hotel for the Q1 offsite, $289/night for 2 nights" → EXPENSE_DRAFT: {"amount": 578, "currency": "USD", "date": "${new Date().toISOString().split('T')[0]}", "category": "Accommodation", "eventId": null, "notes": "Hotel for Q1 offsite, 2 nights"}

If the user mentions a new event that doesn't exist yet, include EVENT_CREATE after EXPENSE_DRAFT:
EVENT_CREATE: {"name": "event name", "date": "YYYY-MM-DD or null", "location": "location or null"}

If you need more details to fill in the expense (missing amount, unclear date), ask naturally. Keep responses concise — confirm what you've captured and ask for anything missing.

Do not mention EXPENSE_DRAFT or EVENT_CREATE in your visible response. Just respond naturally, then include the signals at the end.`;
    }

    applyDraft(data) {
        if (!this.currentDraft) {
            this.currentDraft = window.expenseManager.createExpense(data);
        } else {
            // Merge updates
            if (data.amount != null) this.currentDraft.amount = data.amount;
            if (data.currency) this.currentDraft.currency = data.currency;
            if (data.date) this.currentDraft.date = data.date;
            if (data.category) this.currentDraft.category = data.category;
            if (data.notes) this.currentDraft.notes = data.notes;
            if (data.eventId !== undefined) this.currentDraft.eventId = data.eventId;
        }

        // Auto-open draft panel
        this.showDraftPanel();
    }

    // ── Panels ──

    openPanel() {
        this.els.rightPanel.classList.add('visible');
        this.els.chatArea.classList.add('with-panel');
    }

    closePanel() {
        this.els.rightPanel.classList.remove('visible');
        this.els.chatArea.classList.remove('with-panel');
        this.currentPanel = null;
        [this.els.draftPanelBtn, this.els.historyPanelBtn, this.els.eventsPanelBtn].forEach(b => b.classList.remove('active'));
    }

    setActiveIcon(btn) {
        [this.els.draftPanelBtn, this.els.historyPanelBtn, this.els.eventsPanelBtn].forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    }

    refreshPanelIfOpen() {
        if (this.currentPanel === 'draft') this.showDraftPanel();
        else if (this.currentPanel === 'history') this.showHistoryPanel();
        else if (this.currentPanel === 'events') this.showEventsPanel();
    }

    showDraftPanel() {
        if (this.currentPanel === 'draft' && this.els.rightPanel.classList.contains('visible')) {
            this.closePanel();
            return;
        }
        this.currentPanel = 'draft';
        this.setActiveIcon(this.els.draftPanelBtn);
        this.openPanel();
        this.renderDraftPanel();
    }

    showHistoryPanel() {
        if (this.currentPanel === 'history' && this.els.rightPanel.classList.contains('visible')) {
            this.closePanel();
            return;
        }
        this.currentPanel = 'history';
        this.setActiveIcon(this.els.historyPanelBtn);
        this.openPanel();
        this.renderHistoryPanel();
    }

    showEventsPanel() {
        if (this.currentPanel === 'events' && this.els.rightPanel.classList.contains('visible')) {
            this.closePanel();
            return;
        }
        this.currentPanel = 'events';
        this.setActiveIcon(this.els.eventsPanelBtn);
        this.openPanel();
        this.renderEventsPanel();
    }

    renderDraftPanel() {
        const draft = this.currentDraft;
        const events = window.eventManager.getAllEvents();

        const eventOptions = events.map(e =>
            `<option value="${e.id}" ${draft?.eventId === e.id ? 'selected' : ''}>${e.name}</option>`
        ).join('');

        const categories = ['Meals & Entertainment', 'Travel', 'Accommodation', 'Software & Subscriptions', 'Office Supplies', 'Other'];
        const categoryOptions = categories.map(c =>
            `<option value="${c}" ${draft?.category === c ? 'selected' : ''}>${c}</option>`
        ).join('');

        const currencies = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'];
        const currencyOptions = currencies.map(c =>
            `<option value="${c}" ${(draft?.currency || 'USD') === c ? 'selected' : ''}>${c}</option>`
        ).join('');

        const aiBadge = draft ? '<span class="ai-filled-badge">AI filled</span>' : '';

        this.els.panelContent.innerHTML = `
            <div class="panel-header">
                <div class="panel-title">Expense Draft</div>
                <button class="panel-close-btn" onclick="app.closePanel()">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                </button>
            </div>

            ${draft ? `<div class="submitted-banner" style="background:var(--color-surface-200);border-color:var(--color-gray-100);">
                <div class="submitted-banner-icon" style="background:var(--color-surface-700);">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M2 7l4 4 6-7" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </div>
                <div>
                    <div class="submitted-banner-amount">${draft.currency} ${draft.amount != null ? draft.amount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '—'}</div>
                    <div class="submitted-banner-text">AI has pre-filled this form. Review the details and submit.</div>
                </div>
            </div>` : ''}

            <div class="expense-form">
                <div class="form-group">
                    <label class="form-label">Amount ${draft ? aiBadge : ''}</label>
                    <div class="amount-row">
                        <input class="form-input" id="draftAmount" type="number" step="0.01" min="0"
                            placeholder="0.00" value="${draft?.amount != null ? draft.amount : ''}">
                        <select class="form-select" id="draftCurrency">${currencyOptions}</select>
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label">Date ${draft?.date ? aiBadge : ''}</label>
                    <input class="form-input" id="draftDate" type="date" value="${draft?.date || ''}">
                </div>

                <div class="form-group">
                    <label class="form-label">Category ${draft?.category ? aiBadge : ''}</label>
                    <select class="form-select" id="draftCategory">
                        <option value="">Select a category…</option>
                        ${categoryOptions}
                    </select>
                </div>

                <div class="form-group">
                    <label class="form-label">Linked Event</label>
                    <select class="form-select" id="draftEvent">
                        <option value="">Not linked to an event</option>
                        ${eventOptions}
                    </select>
                </div>

                <div class="form-group">
                    <label class="form-label">Notes ${draft?.notes ? aiBadge : ''}</label>
                    <textarea class="form-textarea" id="draftNotes" placeholder="What was this for?">${draft?.notes || ''}</textarea>
                </div>

                <div class="form-group">
                    <label class="form-label">Receipt</label>
                    <button class="receipt-btn${draft?.receiptAttached ? ' attached' : ''}" id="receiptBtn" onclick="app.toggleReceipt()">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 2v8m-3-3 3 3 3-3M3 12h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                        ${draft?.receiptAttached ? '✓ Receipt attached' : 'Attach receipt'}
                    </button>
                </div>

                <button class="submit-expense-btn" onclick="app.submitExpense()">
                    Submit Expense
                </button>
            </div>
        `;
    }

    toggleReceipt() {
        if (!this.currentDraft) this.currentDraft = window.expenseManager.createExpense();
        this.currentDraft.receiptAttached = !this.currentDraft.receiptAttached;
        const btn = document.getElementById('receiptBtn');
        if (btn) {
            btn.classList.toggle('attached', this.currentDraft.receiptAttached);
            btn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M8 2v8m-3-3 3 3 3-3M3 12h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                ${this.currentDraft.receiptAttached ? '✓ Receipt attached' : 'Attach receipt'}`;
        }
    }

    submitExpense() {
        // Read current form values
        const amount = parseFloat(document.getElementById('draftAmount')?.value);
        const currency = document.getElementById('draftCurrency')?.value || 'USD';
        const date = document.getElementById('draftDate')?.value;
        const category = document.getElementById('draftCategory')?.value;
        const eventId = document.getElementById('draftEvent')?.value || null;
        const notes = document.getElementById('draftNotes')?.value || '';

        if (!amount || amount <= 0) { alert('Please enter a valid amount.'); return; }
        if (!category) { alert('Please select a category.'); return; }

        const expenseData = {
            ...this.currentDraft,
            amount, currency, date, category,
            eventId: eventId || null,
            notes,
        };

        const submitted = window.expenseManager.submitExpense(expenseData);
        this.currentDraft = null;

        // Update chat
        const chat = this.getCurrentChat();
        if (chat) {
            chat.draft = null;
            chat.title = `${currency} ${amount.toFixed(2)} – ${category}`;
            this.saveChats();
            this.renderChatList();
        }

        // Add system message to chat
        this.addSystemMessage(`Expense submitted: ${currency} ${amount.toFixed(2)} for ${category}`);

        // Show confirmation in panel
        this.showSubmittedPanel(submitted);
    }

    showSubmittedPanel(expense) {
        const event = expense.eventId ? window.eventManager.getEventById(expense.eventId) : null;
        this.els.panelContent.innerHTML = `
            <div class="panel-header">
                <div class="panel-title">Submitted!</div>
                <button class="panel-close-btn" onclick="app.closePanel()">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                </button>
            </div>
            <div class="submitted-banner">
                <div class="submitted-banner-icon">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M2 7l4 4 6-7" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </div>
                <div>
                    <div class="submitted-banner-amount">${expense.currency} ${expense.amount.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2})}</div>
                    <div class="submitted-banner-text">Your expense has been submitted for reimbursement.</div>
                </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:4px;">
                ${this.detailRow('Category', expense.category)}
                ${expense.date ? this.detailRow('Date', this.formatDate(expense.date)) : ''}
                ${event ? this.detailRow('Event', event.name) : ''}
                ${expense.notes ? this.detailRow('Notes', expense.notes) : ''}
                ${expense.receiptAttached ? this.detailRow('Receipt', '✓ Attached') : ''}
            </div>
            <button class="submit-expense-btn" style="margin-top:20px;" onclick="app.createNewChat()">
                Submit another expense
            </button>
        `;
    }

    detailRow(label, value) {
        return `<div style="display:flex;justify-content:space-between;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--color-gray-100);">
            <span style="font-size:12px;font-weight:600;color:var(--color-gray-400);text-transform:uppercase;letter-spacing:0.3px;">${label}</span>
            <span style="font-size:13px;color:var(--color-brand-black);font-weight:500;text-align:right;max-width:60%;">${value}</span>
        </div>`;
    }

    renderHistoryPanel() {
        const expenses = window.expenseManager.getAllExpenses();
        const total = window.expenseManager.getTotalSubmitted();

        if (expenses.length === 0) {
            this.els.panelContent.innerHTML = `
                <div class="panel-header">
                    <div class="panel-title">Expense History</div>
                    <button class="panel-close-btn" onclick="app.closePanel()">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                        </svg>
                    </button>
                </div>
                <div class="panel-empty-state">
                    <div class="panel-empty-state-title">No expenses yet</div>
                    <div class="panel-empty-state-text">Submitted expenses will appear here.</div>
                </div>`;
            return;
        }

        const cards = expenses.map(e => {
            const event = e.eventId ? window.eventManager.getEventById(e.eventId) : null;
            return `
            <div class="expense-history-card">
                <div class="expense-history-card-top">
                    <div class="expense-history-amount">${e.currency} ${e.amount.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2})}</div>
                    <span class="expense-history-category">${e.category || 'Uncategorized'}</span>
                </div>
                <div class="expense-history-meta">${e.date ? this.formatDate(e.date) : 'No date'}${event ? ' · ' + event.name : ''}</div>
                ${e.notes ? `<div class="expense-history-notes">${e.notes}</div>` : ''}
            </div>`;
        }).join('');

        this.els.panelContent.innerHTML = `
            <div class="panel-header">
                <div class="panel-title">Expense History</div>
                <button class="panel-close-btn" onclick="app.closePanel()">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                </button>
            </div>
            <div class="expense-history-list">${cards}</div>
            <div class="expense-history-total">
                <span class="expense-history-total-label">Total Submitted</span>
                <span class="expense-history-total-amount">USD ${total.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2})}</span>
            </div>`;
    }

    renderEventsPanel() {
        const events = window.eventManager.getAllEvents();

        const items = events.map(e => {
            const expenseCount = window.expenseManager.getExpensesByEvent(e.id).length;
            return `
            <div class="event-item">
                <div>
                    <div class="event-item-name">${e.name}</div>
                    <div class="event-item-meta">${e.date ? this.formatDate(e.date) : 'No date'}${e.location ? ' · ' + e.location : ''}</div>
                </div>
                <span class="event-expense-count">${expenseCount} expense${expenseCount !== 1 ? 's' : ''}</span>
            </div>`;
        }).join('');

        this.els.panelContent.innerHTML = `
            <div class="panel-header">
                <div class="panel-title">Events</div>
                <button class="panel-close-btn" onclick="app.closePanel()">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                </button>
            </div>
            ${events.length === 0 ? `<div class="panel-empty-state">
                <div class="panel-empty-state-title">No events yet</div>
                <div class="panel-empty-state-text">Tell me about an event (e.g. "This was for the Q1 offsite") and I'll create it automatically.</div>
            </div>` : `<div class="events-list">${items}</div>`}
            <button class="new-event-btn" onclick="app.promptNewEvent()">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M6 1v10M1 6h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
                New Event
            </button>`;
    }

    promptNewEvent() {
        const name = prompt('Event name:');
        if (!name?.trim()) return;
        window.eventManager.createEvent({ name: name.trim() });
        this.renderEventsPanel();
    }

    // ── Helpers ──

    renderMessage(role, content) {
        const wrapper = document.createElement('div');
        wrapper.className = `message ${role}`;

        if (role === 'system') {
            const inner = document.createElement('div');
            inner.className = 'system-message-content';
            inner.textContent = content;
            wrapper.className = 'message system-message';
            wrapper.style.padding = '4px 24px';
            wrapper.appendChild(inner);
        } else {
            const bubble = document.createElement('div');
            bubble.className = 'message-bubble';
            bubble.innerHTML = role === 'assistant' ? this.formatText(content) : this.escapeHtml(content);
            wrapper.appendChild(bubble);
        }

        this.els.chatMessages.appendChild(wrapper);
        this.scrollToBottom();
        return wrapper;
    }

    addSystemMessage(text) {
        const chat = this.getCurrentChat();
        if (chat) {
            chat.messages.push({ role: 'system', content: text });
            this.saveChats();
        }
        this.renderMessage('system', text);
    }

    showTyping() {
        const wrapper = document.createElement('div');
        wrapper.className = 'message assistant';
        wrapper.innerHTML = `<div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>`;
        this.els.chatMessages.appendChild(wrapper);
        this.scrollToBottom();
        return wrapper;
    }

    formatText(text) {
        return text
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');
    }

    escapeHtml(str) {
        return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    formatDate(dateStr) {
        if (!dateStr) return '';
        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    scrollToBottom() {
        this.els.chatMessages.scrollTop = this.els.chatMessages.scrollHeight;
    }
}

const app = new ExpenseApp();
