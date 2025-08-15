document.addEventListener('DOMContentLoaded', function() {
    // DOM元素
    const notesGrid = document.getElementById('notes-grid');
    const newNoteBtn = document.getElementById('new-note-btn');
    const noteModal = document.getElementById('note-modal');
    const closeBtn = document.querySelector('.close-btn');
    const cancelBtn = document.getElementById('cancel-btn');
    const noteForm = document.getElementById('note-form');
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const tagsList = document.querySelectorAll('#tags-list li');
    const totalNotesEl = document.getElementById('total-notes');
    const todayNotesEl = document.getElementById('today-notes');
    
    // 笔记数据
    let notes = JSON.parse(localStorage.getItem('notes')) || [];
    let currentTag = 'all';
    let searchQuery = '';
    let editingNoteId = null;
    
    // 初始化应用
    initApp();
    
    // 事件监听器
    newNoteBtn.addEventListener('click', openNewNoteModal);
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    noteForm.addEventListener('submit', saveNote);
    searchBtn.addEventListener('click', searchNotes);
    searchInput.addEventListener('keyup', function(e) {
        if (e.key === 'Enter') {
            searchNotes();
        }
    });
    
    // 标签筛选
    tagsList.forEach(tag => {
        tag.addEventListener('click', function() {
            // 更新活动标签
            tagsList.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            // 更新当前标签并重新渲染笔记
            currentTag = this.dataset.tag;
            renderNotes();
        });
    });
    
    // 初始化应用
    function initApp() {
        // 检查是否有示例数据
        if (notes.length === 0) {
            const exampleNotes = [
                {
                    id: generateId(),
                    title: '欢迎使用学习笔记',
                    content: '这是一个示例笔记。您可以点击"新建笔记"按钮创建新笔记，或点击此笔记进行编辑。',
                    tags: ['study'],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                },
                {
                    id: generateId(),
                    title: '重要提醒',
                    content: '记得定期复习您的笔记，这是学习的关键！',
                    tags: ['important', 'study'],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                }
            ];
            
            notes = exampleNotes;
            saveToLocalStorage();
        }
        
        updateStats();
        renderNotes();
    }
    
    // 打开新建笔记模态框
    function openNewNoteModal() {
        editingNoteId = null;
        document.getElementById('modal-title').textContent = '新建笔记';
        document.getElementById('note-id').value = '';
        document.getElementById('note-title').value = '';
        document.getElementById('note-content').value = '';
        
        // 清除所有选中的标签
        document.querySelectorAll('input[name="note-tags"]').forEach(checkbox => {
            checkbox.checked = false;
        });
        
        noteModal.style.display = 'flex';
        document.getElementById('note-title').focus();
    }
    
    // 打开编辑笔记模态框
    function openEditNoteModal(noteId) {
        const note = notes.find(note => note.id === noteId);
        if (!note) return;
        
        editingNoteId = noteId;
        document.getElementById('modal-title').textContent = '编辑笔记';
        document.getElementById('note-id').value = note.id;
        document.getElementById('note-title').value = note.title;
        document.getElementById('note-content').value = note.content;
        
        // 设置标签
        document.querySelectorAll('input[name="note-tags"]').forEach(checkbox => {
            checkbox.checked = note.tags.includes(checkbox.value);
        });
        
        noteModal.style.display = 'flex';
    }
    
    // 关闭模态框
    function closeModal() {
        noteModal.style.display = 'none';
    }
    
    // 保存笔记
    function saveNote(e) {
        e.preventDefault();
        
        const noteId = document.getElementById('note-id').value;
        const title = document.getElementById('note-title').value.trim();
        const content = document.getElementById('note-content').value.trim();
        
        // 获取选中的标签
        const selectedTags = [];
        document.querySelectorAll('input[name="note-tags"]:checked').forEach(checkbox => {
            selectedTags.push(checkbox.value);
        });
        
        if (!title || !content) {
            alert('标题和内容不能为空');
            return;
        }
        
        const now = new Date().toISOString();
        
        if (noteId) {
            // 更新现有笔记
            const noteIndex = notes.findIndex(note => note.id === noteId);
            if (noteIndex !== -1) {
                notes[noteIndex] = {
                    ...notes[noteIndex],
                    title,
                    content,
                    tags: selectedTags,
                    updatedAt: now
                };
            }
        } else {
            // 创建新笔记
            const newNote = {
                id: generateId(),
                title,
                content,
                tags: selectedTags,
                createdAt: now,
                updatedAt: now
            };
            
            notes.unshift(newNote);
        }
        
        saveToLocalStorage();
        closeModal();
        updateStats();
        renderNotes();
    }
    
    // 删除笔记
    function deleteNote(noteId) {
        if (confirm('确定要删除此笔记吗？')) {
            notes = notes.filter(note => note.id !== noteId);
            saveToLocalStorage();
            updateStats();
            renderNotes();
        }
    }
    
    // 搜索笔记
    function searchNotes() {
        searchQuery = searchInput.value.trim().toLowerCase();
        renderNotes();
    }
    
    // 渲染笔记列表
    function renderNotes() {
        // 过滤笔记
        let filteredNotes = [...notes];
        
        // 按标签过滤
        if (currentTag !== 'all') {
            filteredNotes = filteredNotes.filter(note => note.tags.includes(currentTag));
        }
        
        // 按搜索查询过滤
        if (searchQuery) {
            filteredNotes = filteredNotes.filter(note => 
                note.title.toLowerCase().includes(searchQuery) || 
                note.content.toLowerCase().includes(searchQuery)
            );
        }
        
        // 清空网格
        notesGrid.innerHTML = '';
        
        // 显示空状态或笔记
        if (filteredNotes.length === 0) {
            notesGrid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-book-open"></i>
                    <p>${searchQuery ? '没有找到匹配的笔记' : '暂无笔记，点击"新建笔记"开始记录'}</p>
                </div>
            `;
        } else {
            // 渲染笔记卡片
            filteredNotes.forEach(note => {
                const noteCard = document.createElement('div');
                noteCard.className = 'note-card';
                noteCard.innerHTML = `
                    <h3>${note.title}</h3>
                    <p>${note.content}</p>
                    <div class="note-footer">
                        <div class="note-tags">
                            ${note.tags.map(tag => `
                                <span class="note-tag">
                                    ${getTagIcon(tag)}
                                    ${getTagName(tag)}
                                </span>
                            `).join('')}
                        </div>
                        <div class="note-actions">
                            <button class="edit-btn" data-id="${note.id}">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="delete-btn" data-id="${note.id}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `;
                
                // 添加点击事件（点击卡片任意位置打开编辑）
                noteCard.addEventListener('click', (e) => {
                    // 如果点击的是按钮，不触发卡片点击事件
                    if (e.target.closest('.note-actions')) return;
                    
                    openEditNoteModal(note.id);
                });
                
                notesGrid.appendChild(noteCard);
            });
            
            // 添加编辑和删除按钮的事件监听器
            document.querySelectorAll('.edit-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openEditNoteModal(btn.dataset.id);
                });
            });
            
            document.querySelectorAll('.delete-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    deleteNote(btn.dataset.id);
                });
            });
        }
    }
    
    // 更新统计信息
    function updateStats() {
        totalNotesEl.textContent = notes.length;
        
        // 计算今天创建的笔记
        const today = new Date().toDateString();
        const todayNotes = notes.filter(note => {
            return new Date(note.createdAt).toDateString() === today;
        });
        
        todayNotesEl.textContent = todayNotes.length;
    }
    
    // 保存到本地存储
    function saveToLocalStorage() {
        localStorage.setItem('notes', JSON.stringify(notes));
    }
    
    // 生成随机ID
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    // 获取标签图标
    function getTagIcon(tag) {
        const icons = {
            important: '<i class="fas fa-star"></i>',
            study: '<i class="fas fa-graduation-cap"></i>',
            work: '<i class="fas fa-briefcase"></i>',
            personal: '<i class="fas fa-heart"></i>'
        };
        
        return icons[tag] || '';
    }
    
    // 获取标签名称
    function getTagName(tag) {
        const names = {
            important: '重要',
            study: '学习',
            work: '工作',
            personal: '个人'
        };
        
        return names[tag] || tag;
    }
});
