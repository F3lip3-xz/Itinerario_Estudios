const DAYS = ['lunes','martes','miercoles','jueves','viernes','sabado','domingo'];
const DAY_NAMES = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];

document.addEventListener('DOMContentLoaded', () => {
    loadTheme();
    generateTabs();
    generateDays();
    loadAllTasks();
    activateSavedTab();
    setupDragAndDrop();
    setupKeyboard();
});

// === TEMA ===
function changeTheme(theme) {
    document.body.className = theme + '-theme';
    localStorage.setItem('theme', theme);
    updateThemeIcon(theme);
}

function loadTheme() {
    const theme = localStorage.getItem('theme') || 'dark-purple';
    document.body.className = theme + '-theme';
    updateThemeIcon(theme);
}

function updateThemeIcon(theme) {
    const icons = { 'dark-purple': 'Oscuro', 'light': 'Claro', 'custom': 'Azul' };
    document.getElementById('theme-icon').textContent = icons[theme];
}

// === GENERAR UI ===
function generateTabs() {
    const desktop = document.getElementById('desktop-tabs');
    const mobile = document.getElementById('mobile-tablist');
    DAYS.forEach((day, i) => {
        const btn = (parent, isMobile) => {
            const el = document.createElement(isMobile ? 'button' : 'button');
            el.className = isMobile ? 'list-group-item list-group-item-action' : 'nav-link';
            el.textContent = DAY_NAMES[i];
            el.setAttribute('data-bs-toggle', 'tab');
            el.setAttribute('data-bs-target', `#${day}`);
            el.role = 'tab';
            if (!isMobile) {
                const li = document.createElement('li');
                li.className = 'nav-item';
                li.appendChild(el);
                parent.appendChild(li);
            } else {
                parent.appendChild(el);
            }
        };
        btn(desktop, false);
        btn(mobile, true);
    });
}

function generateDays() {
    const content = document.getElementById('myTabContent');
    DAYS.forEach((day, i) => {
        const div = document.createElement('div');
        div.className = 'tab-pane fade';
        div.id = day;
        div.innerHTML = `
            <h5 class="text-center mb-3">${DAY_NAMES[i]}</h5>
            <ul class="list-group task-list" id="${day}-tasks"></ul>
            <div class="mt-3 d-flex gap-2">
                <input type="text" class="form-control" id="new-task-${day}" placeholder="Nueva tarea..." aria-label="Nueva tarea">
                <button class="btn btn-primary btn-sm" onclick="addTask('${day}')">Agregar</button>
            </div>
        `;
        content.appendChild(div);
    });
}

// === TAREAS - VERSIÓN CORREGIDA ===
function createTaskElement(text, completed = false, day, priority = false) {
    const li = document.createElement('li');
    li.className = 'list-group-item task-item';
    if (completed) li.classList.add('completed');
    if (priority) li.classList.add('priority');
    li.draggable = true;

    li.innerHTML = `
        <input type="checkbox" class="form-check-input" ${completed?'checked':''}>
        <label class="form-check-label flex-grow-1">${escapeHtml(text)}</label>
        <button class="btn btn-sm btn-outline-warning priority-btn" aria-label="Prioridad">⭐</button>
        <button class="btn btn-sm btn-outline-secondary" aria-label="Editar">Editar</button>
        <button class="btn btn-sm btn-outline-danger" aria-label="Eliminar">Eliminar</button>
    `;

    const checkbox = li.querySelector('input');
    const label = li.querySelector('label');
    const priorityBtn = li.querySelector('.priority-btn');
    const editBtn = li.querySelectorAll('button')[1];
    const delBtn = li.querySelectorAll('button')[2];

    checkbox.onchange = () => { 
        li.classList.toggle('completed', checkbox.checked); 
        saveTasks(day); 
        updateProgress(); 
    };
    
    label.ondblclick = () => startEdit(label, day);
    priorityBtn.onclick = () => togglePriority(li, day);
    editBtn.onclick = () => startEdit(label, day);
    delBtn.onclick = () => { 
        if(confirm('¿Eliminar esta tarea?')) { 
            li.remove(); 
            saveTasks(day); 
            updateProgress(); 
        }
    };

    return li;
}

// Función auxiliar para prevenir XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Toggle de prioridad
function togglePriority(li, day) {
    li.classList.toggle('priority');
    saveTasks(day);
    showToast(li.classList.contains('priority') ? 'Tarea marcada como prioritaria' : 'Prioridad removida', 'info');
}

function addTask(day) {
    const input = document.getElementById(`new-task-${day}`);
    const text = input.value.trim();
    
    if (!text) {
        showToast('Por favor, ingresa una tarea', 'warning');
        input.focus();
        return;
    }
    
    const ul = document.getElementById(`${day}-tasks`);
    ul.appendChild(createTaskElement(text, false, day, false));
    input.value = '';
    saveTasks(day);
    updateProgress();
    showToast('Tarea añadida', 'success');
}

function startEdit(label, day) {
    const text = label.textContent;
    const input = document.createElement('input');
    input.type = 'text'; 
    input.value = text; 
    input.className = 'form-control form-control-sm d-inline-block';
    input.style.width = '60%';
    label.replaceWith(input); 
    input.focus(); 
    input.select();

    const finish = () => {
        const newText = input.value.trim();
        const newLabel = document.createElement('label');
        newLabel.className = 'form-check-label flex-grow-1';
        newLabel.textContent = newText || text;
        newLabel.ondblclick = () => startEdit(newLabel, day);
        input.replaceWith(newLabel);
        saveTasks(day);
        
        if (newText && newText !== text) {
            showToast('Tarea actualizada', 'success');
        }
    };
    
    input.onblur = finish;
    input.onkeydown = e => { 
        if(e.key === 'Enter') finish(); 
        if(e.key === 'Escape') {
            input.value = text; 
            finish();
        } 
    };
}

// === PROGRESO ===
function updateProgress() {
    const active = document.querySelector('.tab-pane.show.active');
    if (!active) return;
    const day = active.id;
    const tasks = document.querySelectorAll(`#${day}-tasks .task-item`);
    const completed = document.querySelectorAll(`#${day}-tasks .completed`).length;
    const percent = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
    document.getElementById('day-progress').style.width = percent + '%';
    document.getElementById('progress-text').textContent = `${percent}% completado`;
}

// === DRAG & DROP ===
function setupDragAndDrop() {
    document.querySelectorAll('.task-list').forEach(ul => {
        ul.addEventListener('dragstart', e => {
            if (e.target.classList.contains('task-item')) {
                e.target.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
            }
        });
        
        ul.addEventListener('dragend', e => {
            document.querySelectorAll('.task-item.dragging').forEach(item => {
                item.classList.remove('dragging');
            });
            const day = ul.closest('.tab-pane').id;
            saveTasks(day);
        });
        
        ul.addEventListener('dragover', e => {
            e.preventDefault();
            const afterElement = getDragAfterElement(ul, e.clientY);
            const dragging = document.querySelector('.dragging');
            if (afterElement == null) {
                ul.appendChild(dragging);
            } else {
                ul.insertBefore(dragging, afterElement);
            }
        });
        
        ul.addEventListener('drop', e => {
            e.preventDefault();
        });
    });
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.task-item:not(.dragging)')];
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// === EXPORTAR / IMPORTAR ===
function exportAll() {
    const data = {};
    DAYS.forEach(day => {
        const tasks = JSON.parse(localStorage.getItem(`tasks-${day}`) || '[]');
        data[day] = tasks;
    });
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; 
    a.download = 'itinerario-estudio.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Datos exportados correctamente', 'success');
}

function importAll() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = e => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = ev => {
            try {
                const data = JSON.parse(ev.target.result);
                DAYS.forEach(day => {
                    if (data[day]) {
                        localStorage.setItem(`tasks-${day}`, JSON.stringify(data[day]));
                        loadTasks(day);
                    }
                });
                updateProgress();
                showToast('Datos importados correctamente', 'success');
            } catch (err) {
                console.error('Error al importar:', err);
                showToast('Error: Archivo corrupto o formato inválido', 'danger');
            }
        };
        reader.onerror = () => {
            showToast('Error al leer el archivo', 'danger');
        };
        reader.readAsText(file);
    };
    input.click();
}

// === PERSISTENCIA MEJORADA ===
function saveTasks(day) {
    try {
        const tasks = [];
        document.querySelectorAll(`#${day}-tasks .task-item`).forEach(li => {
            tasks.push({
                text: li.querySelector('label').textContent,
                completed: li.classList.contains('completed'),
                priority: li.classList.contains('priority')
            });
        });
        localStorage.setItem(`tasks-${day}`, JSON.stringify(tasks));
    } catch (error) {
        console.error('Error al guardar tareas:', error);
        showToast('Error al guardar los cambios', 'danger');
    }
}

function loadTasks(day) {
    let tasks = [];
    try {
        tasks = JSON.parse(localStorage.getItem(`tasks-${day}`) || '[]');
    } catch (error) {
        console.error('Error al cargar tareas:', error);
        // Intentar recuperar datos corruptos
        try {
            localStorage.removeItem(`tasks-${day}`);
        } catch (e) {
            console.error('No se pudo limpiar el localStorage:', e);
        }
        tasks = [];
    }
    
    const ul = document.getElementById(`${day}-tasks`);
    if (ul) {
        ul.innerHTML = '';
        tasks.forEach(t => ul.appendChild(createTaskElement(t.text, t.completed, day, t.priority)));
    }
}

function loadAllTasks() { 
    DAYS.forEach(loadTasks); 
    updateProgress(); 
}

// === ESTADÍSTICAS SEMANALES ===
function showWeeklyProgress() {
    let totalTasks = 0;
    let completedTasks = 0;
    let priorityTasks = 0;
    
    DAYS.forEach(day => {
        const tasks = JSON.parse(localStorage.getItem(`tasks-${day}`) || '[]');
        totalTasks += tasks.length;
        completedTasks += tasks.filter(t => t.completed).length;
        priorityTasks += tasks.filter(t => t.priority).length;
    });
    
    const completionPercent = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const priorityPercent = totalTasks ? Math.round((priorityTasks / totalTasks) * 100) : 0;
    
    // Crear modal con estadísticas
    const modalHtml = `
        <div class="modal fade" id="statsModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content" style="background: var(--card-bg); color: var(--text-color);">
                    <div class="modal-header border-bottom-0">
                        <h5 class="modal-title">📊 Progreso Semanal</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Cerrar"></button>
                    </div>
                    <div class="modal-body">
                        <div class="row text-center mb-4">
                            <div class="col-4">
                                <h3>${totalTasks}</h3>
                                <small>Total Tareas</small>
                            </div>
                            <div class="col-4">
                                <h3>${completedTasks}</h3>
                                <small>Completadas</small>
                            </div>
                            <div class="col-4">
                                <h3>${priorityTasks}</h3>
                                <small>Prioritarias</small>
                            </div>
                        </div>
                        
                        <div class="mb-3">
                            <label class="form-label">Progreso General: ${completionPercent}%</label>
                            <div class="progress" style="height: 20px;">
                                <div class="progress-bar" style="width: ${completionPercent}%">${completionPercent}%</div>
                            </div>
                        </div>
                        
                        <div class="mb-3">
                            <label class="form-label">Tareas Prioritarias: ${priorityPercent}%</label>
                            <div class="progress" style="height: 20px;">
                                <div class="progress-bar bg-warning" style="width: ${priorityPercent}%">${priorityPercent}%</div>
                            </div>
                        </div>
                        
                        <div class="mt-3">
                            <h6>Progreso por Día:</h6>
                            ${DAYS.map(day => {
                                const dayTasks = JSON.parse(localStorage.getItem(`tasks-${day}`) || '[]');
                                const dayCompleted = dayTasks.filter(t => t.completed).length;
                                const dayPercent = dayTasks.length ? Math.round((dayCompleted / dayTasks.length) * 100) : 0;
                                return `
                                    <div class="d-flex justify-content-between align-items-center mb-2">
                                        <span>${DAY_NAMES[DAYS.indexOf(day)]}</span>
                                        <span>${dayPercent}% (${dayCompleted}/${dayTasks.length})</span>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                    <div class="modal-footer border-top-0">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Eliminar modal existente
    document.querySelector('#statsModal')?.remove();
    
    // Añadir nuevo modal
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    const modal = new bootstrap.Modal(document.getElementById('statsModal'));
    modal.show();
}

// === TAB ACTIVA + TOAST ===
document.querySelectorAll('[data-bs-toggle="tab"]').forEach(tab => {
    tab.addEventListener('shown.bs.tab', e => {
        const day = e.target.getAttribute('data-bs-target').substring(1);
        localStorage.setItem('activeDay', day);
        updateProgress();
    });
});

function activateSavedTab() {
    const saved = localStorage.getItem('activeDay') || 'lunes';
    const el = document.querySelector(`[data-bs-target="#${saved}"]`);
    if (el) new bootstrap.Tab(el).show();
    else updateProgress();
}

// === MEJORAS EN ACCESIBILIDAD Y TECLADO ===
function setupKeyboard() {
    document.addEventListener('keydown', e => {
        // Ctrl+N para nueva tarea
        if (e.ctrlKey && e.key === 'n') {
            e.preventDefault();
            const input = document.querySelector('.tab-pane.show.active .form-control');
            if (input) input.focus();
        }
        
        // Ctrl+→ para siguiente día
        if (e.ctrlKey && e.key === 'ArrowRight') {
            e.preventDefault();
            navigateTabs(1);
        }
        
        // Ctrl+← para día anterior
        if (e.ctrlKey && e.key === 'ArrowLeft') {
            e.preventDefault();
            navigateTabs(-1);
        }
        
        // Ctrl+S para estadísticas
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            showWeeklyProgress();
        }
        
        // Escape para cancelar edición
        if (e.key === 'Escape') {
            const activeInput = document.activeElement;
            if (activeInput.tagName === 'INPUT' && activeInput.type === 'text') {
                activeInput.blur();
            }
        }
    });
}

function navigateTabs(direction) {
    const tabs = document.querySelectorAll('[data-bs-toggle="tab"]');
    const activeTab = document.querySelector('[data-bs-toggle="tab"].active');
    let currentIndex = Array.from(tabs).indexOf(activeTab);
    
    if (currentIndex !== -1) {
        let newIndex = (currentIndex + direction + tabs.length) % tabs.length;
        const newTab = tabs[newIndex];
        bootstrap.Tab.getOrCreateInstance(newTab).show();
    }
}

// === SISTEMA DE NOTIFICACIONES MEJORADO ===
function showToast(msg, type = 'success') {
    // Eliminar toasts existentes para evitar acumulación
    document.querySelectorAll('.custom-toast-container').forEach(toast => toast.remove());
    
    const toastContainer = document.createElement('div');
    toastContainer.className = 'position-fixed bottom-0 end-0 p-3 custom-toast-container';
    toastContainer.style.zIndex = '1100';
    
    const bgClass = type === 'success' ? 'bg-success' : 
                   type === 'warning' ? 'bg-warning' : 
                   type === 'info' ? 'bg-info' : 'bg-danger';
    
    toastContainer.innerHTML = `
        <div class="toast ${bgClass} text-white" role="alert">
            <div class="d-flex">
                <div class="toast-body">${msg}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Cerrar"></button>
            </div>
        </div>
    `;
    
    document.body.appendChild(toastContainer);
    const toastElement = toastContainer.querySelector('.toast');
    const toast = new bootstrap.Toast(toastElement, { delay: 3000 });
    toast.show();
    
    // Limpiar después de cerrar
    toastElement.addEventListener('hidden.bs.toast', () => {
        toastContainer.remove();
    });
}

// === LIMPIEZA PERIÓDICA (OPCIONAL) ===
function cleanupOldData() {
    const lastCleanup = localStorage.getItem('lastCleanup');
    const now = Date.now();
    const oneWeek = 7 * 24 * 60 * 60 * 1000;
    
    if (!lastCleanup || (now - parseInt(lastCleanup)) > oneWeek) {
        // Podrías implementar lógica para archivar tareas antiguas aquí
        localStorage.setItem('lastCleanup', now.toString());
    }
}

// Iniciar limpieza al cargar
cleanupOldData();