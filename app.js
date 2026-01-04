class TodoApp {
    constructor() {
        this.todos = this.loadFromStorage();
        this.currentFilter = 'all';
        this.currentPriorityFilter = 'all';
        this.currentCategoryFilter = 'all';

        this.initElements();
        this.attachEventListeners();
        this.render();
        this.updateCategoryFilter();
    }

    initElements() {
        this.todoInput = document.getElementById('todoInput');
        this.prioritySelect = document.getElementById('prioritySelect');
        this.dueDateInput = document.getElementById('dueDateInput');
        this.categoryInput = document.getElementById('categoryInput');
        this.tagsInput = document.getElementById('tagsInput');
        this.addBtn = document.getElementById('addBtn');
        this.todoList = document.getElementById('todoList');
        this.categoryFilterSelect = document.getElementById('categoryFilter');

        this.totalCount = document.getElementById('totalCount');
        this.activeCount = document.getElementById('activeCount');
        this.completedCount = document.getElementById('completedCount');
    }

    attachEventListeners() {
        this.addBtn.addEventListener('click', () => this.addTodo());
        this.todoInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTodo();
        });

        document.querySelectorAll('[data-filter]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter;
                this.render();
            });
        });

        document.querySelectorAll('[data-priority]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('[data-priority]').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentPriorityFilter = e.target.dataset.priority;
                this.render();
            });
        });

        this.categoryFilterSelect.addEventListener('change', (e) => {
            this.currentCategoryFilter = e.target.value;
            this.render();
        });
    }

    addTodo() {
        const text = this.todoInput.value.trim();
        if (!text) return;

        const todo = {
            id: Date.now(),
            text: text,
            completed: false,
            priority: this.prioritySelect.value,
            dueDate: this.dueDateInput.value || null,
            category: this.categoryInput.value.trim() || null,
            tags: this.tagsInput.value.split(',').map(t => t.trim()).filter(t => t),
            createdAt: new Date().toISOString()
        };

        this.todos.push(todo);
        this.saveToStorage();
        this.clearInputs();
        this.render();
        this.updateCategoryFilter();
    }

    clearInputs() {
        this.todoInput.value = '';
        this.prioritySelect.value = 'medium';
        this.dueDateInput.value = '';
        this.categoryInput.value = '';
        this.tagsInput.value = '';
    }

    toggleTodo(id) {
        const todo = this.todos.find(t => t.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            this.saveToStorage();
            this.render();
        }
    }

    deleteTodo(id) {
        this.todos = this.todos.filter(t => t.id !== id);
        this.saveToStorage();
        this.render();
        this.updateCategoryFilter();
    }

    getFilteredTodos() {
        let filtered = [...this.todos];

        if (this.currentFilter === 'active') {
            filtered = filtered.filter(t => !t.completed);
        } else if (this.currentFilter === 'completed') {
            filtered = filtered.filter(t => t.completed);
        }

        if (this.currentPriorityFilter !== 'all') {
            filtered = filtered.filter(t => t.priority === this.currentPriorityFilter);
        }

        if (this.currentCategoryFilter !== 'all') {
            filtered = filtered.filter(t => t.category === this.currentCategoryFilter);
        }

        return filtered;
    }

    updateCategoryFilter() {
        const categories = [...new Set(this.todos.map(t => t.category).filter(c => c))];

        this.categoryFilterSelect.innerHTML = '<option value="all">すべて</option>';
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            if (category === this.currentCategoryFilter) {
                option.selected = true;
            }
            this.categoryFilterSelect.appendChild(option);
        });

        if (!categories.includes(this.currentCategoryFilter)) {
            this.currentCategoryFilter = 'all';
        }
    }

    render() {
        const filteredTodos = this.getFilteredTodos();

        this.todoList.innerHTML = '';

        filteredTodos.forEach(todo => {
            const li = this.createTodoElement(todo);
            this.todoList.appendChild(li);
        });

        this.updateStats();
    }

    createTodoElement(todo) {
        const li = document.createElement('li');
        li.className = `todo-item${todo.completed ? ' completed' : ''}`;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'todo-checkbox';
        checkbox.checked = todo.completed;
        checkbox.addEventListener('change', () => this.toggleTodo(todo.id));

        const content = document.createElement('div');
        content.className = 'todo-content';

        const text = document.createElement('div');
        text.className = 'todo-text';
        text.textContent = todo.text;

        const meta = document.createElement('div');
        meta.className = 'todo-meta';

        const priorityBadge = document.createElement('span');
        priorityBadge.className = `priority-badge priority-${todo.priority}`;
        priorityBadge.textContent = this.getPriorityText(todo.priority);
        meta.appendChild(priorityBadge);

        if (todo.dueDate) {
            const dueDateSpan = document.createElement('span');
            dueDateSpan.className = 'due-date';
            const isOverdue = new Date(todo.dueDate) < new Date() && !todo.completed;
            if (isOverdue) {
                dueDateSpan.classList.add('overdue');
            }
            dueDateSpan.textContent = `期限: ${this.formatDate(todo.dueDate)}`;
            meta.appendChild(dueDateSpan);
        }

        if (todo.category) {
            const categoryBadge = document.createElement('span');
            categoryBadge.className = 'category-badge';
            categoryBadge.textContent = todo.category;
            meta.appendChild(categoryBadge);
        }

        todo.tags.forEach(tag => {
            const tagSpan = document.createElement('span');
            tagSpan.className = 'tag';
            tagSpan.textContent = `#${tag}`;
            meta.appendChild(tagSpan);
        });

        content.appendChild(text);
        content.appendChild(meta);

        const actions = document.createElement('div');
        actions.className = 'todo-actions';

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.textContent = '削除';
        deleteBtn.addEventListener('click', () => this.deleteTodo(todo.id));

        actions.appendChild(deleteBtn);

        li.appendChild(checkbox);
        li.appendChild(content);
        li.appendChild(actions);

        return li;
    }

    getPriorityText(priority) {
        const map = {
            high: '高',
            medium: '中',
            low: '低'
        };
        return map[priority] || priority;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}/${month}/${day}`;
    }

    updateStats() {
        this.totalCount.textContent = this.todos.length;
        this.activeCount.textContent = this.todos.filter(t => !t.completed).length;
        this.completedCount.textContent = this.todos.filter(t => t.completed).length;
    }

    saveToStorage() {
        localStorage.setItem('todos', JSON.stringify(this.todos));
    }

    loadFromStorage() {
        const stored = localStorage.getItem('todos');
        return stored ? JSON.parse(stored) : [];
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new TodoApp();
});
