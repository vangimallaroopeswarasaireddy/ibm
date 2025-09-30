(function () {
  'use strict';

  /** DOM Elements **/
  const newTaskForm = document.getElementById('newTaskForm');
  const newTaskInput = document.getElementById('newTaskInput');
  const taskListEl = document.getElementById('taskList');
  const emptyStateEl = document.getElementById('emptyState');
  const clearCompletedBtn = document.getElementById('clearCompletedBtn');
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));

  const progressFill = document.getElementById('progressFill');
  const statsTotal = document.getElementById('statsTotal');
  const statsCompleted = document.getElementById('statsCompleted');
  const statsRemaining = document.getElementById('statsRemaining');
  const statsPercent = document.getElementById('statsPercent');

  /** State **/
  const STORAGE_KEY = 'task-manager.tasks.v1';
  const FILTER_KEY = 'task-manager.filter.v1';
  let tasks = [];
  let activeFilter = loadFilter();

  /** Utils **/
  function generateId() {
    return 't_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function createParticleEffect(element) {
    const performance = detectPerformance();
    
    // Skip particle effects on low-end devices
    if (performance.shouldReduceAnimations) {
      return;
    }
    
    const rect = element.getBoundingClientRect();
    const colors = ['#22c55e', '#6aa2ff', '#ff6b6b', '#fbbf24'];
    
    // Further reduce particle count based on performance
    const particleCount = performance.isLowEnd ? 2 : 4;
    
    for (let i = 0; i < particleCount; i++) {
      const particle = document.createElement('div');
      particle.className = 'particle';
      
      // Use transform instead of left/top for better performance
      const x = rect.left + Math.random() * rect.width;
      const y = rect.top + Math.random() * rect.height;
      particle.style.transform = `translate(${x}px, ${y}px)`;
      particle.style.background = colors[Math.floor(Math.random() * colors.length)];
      particle.style.animationDelay = Math.random() * 0.3 + 's';
      
      // Add will-change for GPU acceleration
      particle.style.willChange = 'transform, opacity';
      
      document.body.appendChild(particle);
      
      // Reduce animation duration for better performance
      setTimeout(() => {
        particle.remove();
      }, 1500);
    }
  }

  function animateCounter(element, start, end, duration) {
    const startTime = performance.now();
    const range = end - start;
    let lastUpdate = 0;
    const throttleMs = 16; // ~60fps throttling
    
    function updateCounter(currentTime) {
      // Throttle updates for better performance
      if (currentTime - lastUpdate < throttleMs) {
        requestAnimationFrame(updateCounter);
        return;
      }
      lastUpdate = currentTime;
      
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const current = Math.floor(start + (range * progress));
      
      element.textContent = current;
      
      if (progress < 1) {
        requestAnimationFrame(updateCounter);
      }
    }
    
    requestAnimationFrame(updateCounter);
  }

  function addTypingAnimation(element, text, speed = 50) {
    const performance = detectPerformance();
    
    // Skip typing animation on low-end devices
    if (performance.shouldReduceAnimations) {
      element.textContent = text;
      return;
    }
    
    element.textContent = '';
    element.classList.add('typing-animation');
    
    let i = 0;
    const timer = setInterval(() => {
      element.textContent += text.charAt(i);
      i++;
      if (i > text.length) {
        clearInterval(timer);
        element.classList.remove('typing-animation');
      }
    }, speed);
  }

  function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Failed to parse tasks from storage', e);
      return [];
    }
  }

  function saveFilter() {
    localStorage.setItem(FILTER_KEY, activeFilter);
  }

  function loadFilter() {
    const saved = localStorage.getItem(FILTER_KEY);
    return saved || 'all';
  }

  function setFilter(filter) {
    activeFilter = filter;
    saveFilter();
    filterBtns.forEach(btn => {
      const isActive = btn.dataset.filter === filter;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    render();
  }

  /** CRUD **/
  function addTask(title) {
    const trimmed = title.trim();
    if (!trimmed) return;
    const task = { id: generateId(), title: trimmed, completed: false, createdAt: Date.now() };
    tasks.unshift(task);
    saveTasks();
    
    // Add loading animation to form
    const form = document.getElementById('newTaskForm');
    form.classList.add('loading');
    
    // Add celebration effect
    createParticleEffect(form);
    
    setTimeout(() => {
      form.classList.remove('loading');
      render();
      
      // Add bounce animation to new task
      setTimeout(() => {
        const newTaskElement = document.querySelector(`[data-id="${task.id}"]`);
        if (newTaskElement) {
          newTaskElement.classList.add('new-task-added');
          setTimeout(() => {
            newTaskElement.classList.remove('new-task-added');
          }, 600);
        }
      }, 100);
    }, 200);
  }

  function editTask(id, newTitle) {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const task = tasks.find(t => t.id === id);
    if (task) {
      task.title = trimmed;
      saveTasks();
      render();
    }
  }

  function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      saveTasks();
      
      // Add completion animation
      const taskElement = document.querySelector(`[data-id="${id}"]`);
      if (taskElement) {
        taskElement.classList.toggle('completed', task.completed);
        
        // Add celebration effect for completed tasks
        if (task.completed) {
          taskElement.style.animation = 'checkBounce 0.6s ease-out';
          taskElement.classList.add('celebration');
          createParticleEffect(taskElement);
          
          // Add glow effect to progress bar
          const progressFill = document.getElementById('progressFill');
          progressFill.classList.add('celebrating');
          
          setTimeout(() => {
            taskElement.style.animation = '';
            taskElement.classList.remove('celebration');
            progressFill.classList.remove('celebrating');
          }, 600);
        }
      }
      
      renderStats();
    }
  }

  function deleteTask(id) {
    const taskElement = document.querySelector(`[data-id="${id}"]`);
    if (taskElement) {
      taskElement.classList.add('task-exit');
      setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        render();
      }, 300);
    } else {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      render();
    }
  }

  function clearCompleted() {
    const completedTasks = tasks.filter(t => t.completed);
    if (completedTasks.length === 0) return;
    
    // Animate out completed tasks
    completedTasks.forEach(task => {
      const taskElement = document.querySelector(`[data-id="${task.id}"]`);
      if (taskElement) {
        taskElement.classList.add('task-exit');
      }
    });
    
    setTimeout(() => {
      tasks = tasks.filter(t => !t.completed);
      saveTasks();
      render();
    }, 300);
  }

  /** Rendering **/
  function getFilteredTasks() {
    if (activeFilter === 'active') return tasks.filter(t => !t.completed);
    if (activeFilter === 'completed') return tasks.filter(t => t.completed);
    return tasks;
  }

  function renderStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const remaining = total - completed;
    const percent = total ? Math.round((completed / total) * 100) : 0;
    
    // Animate counters
    animateCounter(statsTotal, parseInt(statsTotal.textContent) || 0, total, 500);
    animateCounter(statsCompleted, parseInt(statsCompleted.textContent) || 0, completed, 500);
    animateCounter(statsRemaining, parseInt(statsRemaining.textContent) || 0, remaining, 500);
    
    // Animate percentage
    const currentPercent = parseInt(statsPercent.textContent) || 0;
    animateCounter(statsPercent, currentPercent, percent, 500);
    
    // Animate progress bar
    progressFill.style.width = percent + '%';
    
    // Add celebration if 100% complete
    if (percent === 100 && total > 0) {
      progressFill.classList.add('celebrating');
      startHeartbeat();
      setTimeout(() => {
        progressFill.classList.remove('celebrating');
      }, 2000);
    }
  }

  function createTaskItem(task) {
    const li = document.createElement('li');
    li.className = 'task task-enter' + (task.completed ? ' completed' : '');
    li.dataset.id = task.id;

    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', 'Mark task as ' + (task.completed ? 'incomplete' : 'complete'));
    checkbox.addEventListener('change', () => toggleTask(task.id));

    // Title view/edit
    const titleWrap = document.createElement('div');
    titleWrap.className = 'task-title';

    const titleText = document.createElement('span');
    titleText.className = 'title-text';
    titleText.textContent = task.title;
    titleText.title = task.title;

    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.value = task.title;
    titleInput.className = 'title-input';
    titleInput.style.display = 'none';

    titleWrap.appendChild(titleText);
    titleWrap.appendChild(titleInput);

    // Actions
    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'icon-btn edit';
    editBtn.type = 'button';
    editBtn.textContent = 'Edit';

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'icon-btn delete';
    deleteBtn.type = 'button';
    deleteBtn.textContent = 'Delete';

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    // Compose
    li.appendChild(checkbox);
    li.appendChild(titleWrap);
    li.appendChild(actions);

    // Edit flow
    function enterEdit() {
      titleText.style.display = 'none';
      titleInput.style.display = '';
      titleInput.focus();
      titleInput.setSelectionRange(0, titleInput.value.length);
    }
    function exitEdit(commit) {
      titleText.style.display = '';
      titleInput.style.display = 'none';
      if (commit) {
        editTask(task.id, titleInput.value);
      }
    }
    editBtn.addEventListener('click', () => enterEdit());
    titleInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        exitEdit(true);
      } else if (e.key === 'Escape') {
        titleInput.value = task.title;
        exitEdit(false);
      }
    });
    titleInput.addEventListener('blur', () => exitEdit(true));

    // Delete
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    return li;
  }

  function render() {
    const items = getFilteredTasks();
    taskListEl.innerHTML = '';
    items.forEach(task => taskListEl.appendChild(createTaskItem(task)));
    emptyStateEl.style.display = tasks.length === 0 ? '' : 'none';
    renderStats();
  }

  /** Event Listeners **/
  newTaskForm.addEventListener('submit', function (e) {
    e.preventDefault();
    addTask(newTaskInput.value);
    newTaskForm.reset();
    newTaskInput.focus();
  });

  // Add floating animation to header on mouse move - Performance Optimized
  const performance = detectPerformance();
  let mouseMoveThrottle = false;
  
  if (!performance.shouldReduceAnimations) {
    document.addEventListener('mousemove', function(e) {
      if (mouseMoveThrottle) return;
      mouseMoveThrottle = true;
      
      requestAnimationFrame(() => {
        const header = document.querySelector('.app-header h1');
        const rect = header.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        
        // Reduce rotation intensity for better performance
        const rotateX = (y / rect.height) * 5; // Reduced from 10 to 5
        const rotateY = (x / rect.width) * 5;  // Reduced from 10 to 5
        
        header.style.transform = `translateZ(20px) rotateX(${-rotateX}deg) rotateY(${rotateY}deg)`;
        mouseMoveThrottle = false;
      });
    });
  }

  // Reset header transform when mouse leaves
  document.addEventListener('mouseleave', function() {
    const header = document.querySelector('.app-header h1');
    header.style.transform = 'translateZ(20px)';
  });

  // Add morphing animation to form on focus
  newTaskInput.addEventListener('focus', function() {
    const form = document.getElementById('newTaskForm');
    form.classList.add('morphing');
  });

  newTaskInput.addEventListener('blur', function() {
    const form = document.getElementById('newTaskForm');
    form.classList.remove('morphing');
  });

  // Add heartbeat animation to progress bar when tasks are being completed
  let heartbeatInterval;
  function startHeartbeat() {
    if (heartbeatInterval) return;
    const progressBar = document.querySelector('.progress-bar');
    progressBar.classList.add('heartbeat');
    heartbeatInterval = setInterval(() => {
      const completed = tasks.filter(t => t.completed).length;
      const total = tasks.length;
      if (completed === total && total > 0) {
        progressBar.classList.remove('heartbeat');
        clearInterval(heartbeatInterval);
        heartbeatInterval = null;
      }
    }, 1000);
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => setFilter(btn.dataset.filter));
  });

  clearCompletedBtn.addEventListener('click', clearCompleted);

  /** Performance Detection and Animation Utilities **/
  function detectPerformance() {
    // Simple performance detection based on device capabilities
    const isLowEnd = navigator.hardwareConcurrency <= 2 || 
                     /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    // Check for reduced motion preference
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    
    return {
      isLowEnd,
      prefersReducedMotion,
      shouldReduceAnimations: isLowEnd || prefersReducedMotion
    };
  }

  function initScrollAnimations() {
    const performance = detectPerformance();
    
    if (performance.shouldReduceAnimations) {
      // Skip scroll animations on low-end devices
      document.querySelectorAll('.scroll-reveal').forEach(el => {
        el.classList.add('revealed');
      });
      return;
    }
    
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.scroll-reveal').forEach(el => {
      observer.observe(el);
    });
  }

  function addFloatingAnimation() {
    const elements = document.querySelectorAll('.floating');
    elements.forEach((el, index) => {
      el.style.animationDelay = (index * 0.5) + 's';
    });
  }

  function initTypingAnimation() {
    const subtitle = document.querySelector('.subtitle');
    if (subtitle && tasks.length === 0) {
      const originalText = subtitle.textContent;
      setTimeout(() => {
        addTypingAnimation(subtitle, originalText, 30);
      }, 1000);
    }
  }

  /** Init **/
  tasks = loadTasks();
  
  // Initialize animations
  initScrollAnimations();
  addFloatingAnimation();
  
  // set initial filter UI
  setFilter(activeFilter);
  
  // Add typing animation to subtitle after page load
  setTimeout(() => {
    initTypingAnimation();
  }, 500);
  
  // initial render happens inside setFilter -> render
})();


