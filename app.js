/* ============================================
   CALORIEFLOW — Application Logic
   Pure vanilla JS with localStorage persistence
   ============================================ */

(function () {
  'use strict';

  // ──────────── Constants ────────────
  const STORAGE_KEY = 'calorieflow_data';
  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const MEAL_CONFIG = {
    breakfast: { icon: '🌅', label: 'Breakfast', order: 0 },
    lunch:    { icon: '☀️', label: 'Lunch', order: 1 },
    dinner:   { icon: '🌙', label: 'Dinner', order: 2 },
    snack:    { icon: '🍿', label: 'Snack', order: 3 },
  };
  const QUICK_ADD_ITEMS = [
    { name: 'Apple',            calories: 95,  protein: 0.5,  carbs: 25,   fat: 0.3,  meal: 'snack' },
    { name: 'Banana',           calories: 105, protein: 1.3,  carbs: 27,   fat: 0.4,  meal: 'snack' },
    { name: 'Chicken Breast',   calories: 165, protein: 31,   carbs: 0,    fat: 3.6,  meal: 'lunch' },
    { name: 'Rice (1 cup)',     calories: 206, protein: 4.3,  carbs: 45,   fat: 0.4,  meal: 'lunch' },
    { name: 'Egg',              calories: 78,  protein: 6,    carbs: 0.6,  fat: 5,    meal: 'breakfast' },
    { name: 'Greek Yogurt',     calories: 100, protein: 17,   carbs: 6,    fat: 0.7,  meal: 'breakfast' },
    { name: 'Salmon',           calories: 208, protein: 20,   carbs: 0,    fat: 13,   meal: 'dinner' },
    { name: 'Sweet Potato',     calories: 103, protein: 2.3,  carbs: 24,   fat: 0.1,  meal: 'dinner' },
    { name: 'Almonds (1oz)',    calories: 164, protein: 6,    carbs: 6,    fat: 14,   meal: 'snack' },
    { name: 'Oatmeal',          calories: 154, protein: 5,    carbs: 27,   fat: 2.6,  meal: 'breakfast' },
  ];
  const RING_CIRCUMFERENCE = 2 * Math.PI * 80; // ~502.65

  // ──────────── Data Model ────────────
  let appData = {
    goal: 2000,
    entries: [], // { id, name, calories, protein, carbs, fat, meal, date }
  };

  // ──────────── DOM References ────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const dom = {
    headerDate:     $('#headerDate'),
    consumedDisplay:$('#consumedDisplay'),
    goalDisplay:    $('#goalDisplay'),
    goalInput:      $('#goalInput'),
    ringProgress:   $('#ringProgress'),
    proteinDisplay: $('#proteinDisplay'),
    proteinBar:     $('#proteinBar'),
    carbsDisplay:   $('#carbsDisplay'),
    carbsBar:       $('#carbsBar'),
    fatDisplay:     $('#fatDisplay'),
    fatBar:         $('#fatBar'),
    remainingDisplay: $('#remainingDisplay'),
    addFoodToggle:  $('#addFoodToggle'),
    addFoodPanel:   $('#addFoodPanel'),
    foodForm:       $('#foodForm'),
    foodName:       $('#foodName'),
    foodCalories:   $('#foodCalories'),
    foodProtein:    $('#foodProtein'),
    foodCarbs:      $('#foodCarbs'),
    foodFat:        $('#foodFat'),
    foodMeal:       $('#foodMeal'),
    quickAddButtons:$('#quickAddButtons'),
    mealGroups:     $('#mealGroups'),
    todayCount:     $('#todayCount'),
    chartContainer: $('#chartContainer'),
    chartGoalLine:  $('#chartGoalLine'),
    statWeekTotal:  $('#statWeekTotal'),
    statAvgDaily:   $('#statAvgDaily'),
    statTopFood:    $('#statTopFood'),
    statStreak:     $('#statStreak'),
    exportBtn:      $('#exportBtn'),
    importBtn:      $('#importBtn'),
    importFileInput:$('#importFileInput'),
    clearBtn:       $('#clearBtn'),
    modalOverlay:   $('#modalOverlay'),
    modalIcon:      $('#modalIcon'),
    modalTitle:     $('#modalTitle'),
    modalText:      $('#modalText'),
    modalCancel:    $('#modalCancel'),
    modalConfirm:   $('#modalConfirm'),
    toast:          $('#toast'),
    toastIcon:      $('#toastIcon'),
    toastText:      $('#toastText'),
  };

  // ──────────── Date Utilities ────────────
  function getToday() {
    return formatDate(new Date());
  }

  function formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getReadableDate(date) {
    const day = DAY_NAMES[date.getDay()];
    const month = MONTH_NAMES[date.getMonth()];
    return `${day}, ${month} ${date.getDate()}, ${date.getFullYear()}`;
  }

  function getLast7Days() {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(formatDate(d));
    }
    return days;
  }

  function getDayLabel(dateStr) {
    const d = new Date(dateStr + 'T12:00:00');
    return DAY_NAMES[d.getDay()];
  }

  // ──────────── LocalStorage ────────────
  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        appData = {
          goal: parsed.goal || 2000,
          entries: Array.isArray(parsed.entries) ? parsed.entries : [],
        };
      }
    } catch (e) {
      console.warn('Failed to load data:', e);
    }
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    } catch (e) {
      console.warn('Failed to save data:', e);
    }
  }

  // ──────────── Computed Values ────────────
  function getTodayEntries() {
    const today = getToday();
    return appData.entries.filter((e) => e.date === today);
  }

  function getEntriesByDate(dateStr) {
    return appData.entries.filter((e) => e.date === dateStr);
  }

  function getTodayTotals() {
    const entries = getTodayEntries();
    return {
      calories: entries.reduce((s, e) => s + (e.calories || 0), 0),
      protein:  entries.reduce((s, e) => s + (e.protein || 0), 0),
      carbs:    entries.reduce((s, e) => s + (e.carbs || 0), 0),
      fat:      entries.reduce((s, e) => s + (e.fat || 0), 0),
      count:    entries.length,
    };
  }

  function getDailyCalories(dateStr) {
    return getEntriesByDate(dateStr).reduce((s, e) => s + (e.calories || 0), 0);
  }

  // ──────────── Rendering ────────────

  // Header
  function renderHeader() {
    dom.headerDate.textContent = getReadableDate(new Date());
  }

  // Dashboard
  function renderDashboard() {
    const totals = getTodayTotals();
    const goal = appData.goal;
    const pct = goal > 0 ? Math.min(totals.calories / goal, 1.5) : 0;
    const displayPct = Math.min(pct, 1);

    // Animated count-up for consumed
    animateNumber(dom.consumedDisplay, totals.calories);

    // Ring progress
    const offset = RING_CIRCUMFERENCE * (1 - displayPct);
    dom.ringProgress.style.strokeDashoffset = offset;

    // Ring color based on status
    let gradientId = 'ringGradient';
    if (pct > 1) gradientId = 'ringGradientDanger';
    else if (pct >= 0.85) gradientId = 'ringGradientWarning';
    else if (pct >= 0.5) gradientId = 'ringGradient';
    else gradientId = 'ringGradientSuccess';
    dom.ringProgress.setAttribute('stroke', `url(#${gradientId})`);

    // Goal display
    dom.goalDisplay.textContent = goal.toLocaleString();
    dom.goalInput.value = goal;

    // Remaining
    const remaining = goal - totals.calories;
    dom.remainingDisplay.textContent = Math.abs(remaining).toLocaleString();
    dom.remainingDisplay.className = 'remaining-calories__number';
    if (remaining >= 0) {
      dom.remainingDisplay.classList.add('remaining-calories__number--positive');
      dom.remainingDisplay.parentElement.querySelector('.remaining-calories__text').textContent = 'remaining';
    } else {
      dom.remainingDisplay.classList.add('remaining-calories__number--negative');
      dom.remainingDisplay.parentElement.querySelector('.remaining-calories__text').textContent = 'over goal';
    }

    // Macro bars — using rough daily targets: 150g protein, 250g carbs, 65g fat
    renderMacroBar('protein', totals.protein, 150, dom.proteinDisplay, dom.proteinBar);
    renderMacroBar('carbs', totals.carbs, 250, dom.carbsDisplay, dom.carbsBar);
    renderMacroBar('fat', totals.fat, 65, dom.fatDisplay, dom.fatBar);
  }

  function renderMacroBar(name, value, target, displayEl, barEl) {
    displayEl.textContent = `${Math.round(value)}g`;
    const pct = Math.min((value / target) * 100, 100);
    barEl.style.width = `${pct}%`;
  }

  function animateNumber(el, target) {
    const current = parseInt(el.textContent.replace(/,/g, '')) || 0;
    if (current === target) return;
    const diff = target - current;
    const duration = 500;
    const steps = 30;
    const stepDuration = duration / steps;
    let step = 0;

    function tick() {
      step++;
      const progress = step / steps;
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(current + diff * eased);
      el.textContent = value.toLocaleString();
      if (step < steps) {
        setTimeout(tick, stepDuration);
      }
    }
    tick();
  }

  // Food Log
  function renderFoodLog() {
    const entries = getTodayEntries();
    dom.todayCount.textContent = `${entries.length} item${entries.length !== 1 ? 's' : ''}`;

    if (entries.length === 0) {
      dom.mealGroups.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">🍽️</div>
          <p class="empty-state__text">No entries yet today.<br/>Tap the button above to add your first meal!</p>
        </div>
      `;
      return;
    }

    // Group by meal type
    const groups = {};
    for (const entry of entries) {
      const meal = entry.meal || 'snack';
      if (!groups[meal]) groups[meal] = [];
      groups[meal].push(entry);
    }

    // Sort meal types by configured order
    const sortedMeals = Object.keys(groups).sort(
      (a, b) => (MEAL_CONFIG[a]?.order ?? 99) - (MEAL_CONFIG[b]?.order ?? 99)
    );

    let html = '';
    for (const meal of sortedMeals) {
      const config = MEAL_CONFIG[meal] || { icon: '🍽️', label: meal };
      const mealEntries = groups[meal];
      const mealCals = mealEntries.reduce((s, e) => s + (e.calories || 0), 0);

      html += `
        <div class="meal-group meal-group--open" data-meal="${meal}">
          <div class="meal-group__header" onclick="window.app.toggleMealGroup(this)">
            <div class="meal-group__left">
              <span class="meal-group__icon">${config.icon}</span>
              <span class="meal-group__name">${config.label}</span>
              <span class="meal-group__count">${mealEntries.length}</span>
            </div>
            <div>
              <span class="meal-group__calories">${mealCals.toLocaleString()} kcal</span>
              <span class="meal-group__chevron">▼</span>
            </div>
          </div>
          <div class="meal-group__entries">
      `;

      for (let i = 0; i < mealEntries.length; i++) {
        const e = mealEntries[i];
        html += `
          <div class="food-entry" style="animation-delay: ${i * 0.05}s" data-id="${e.id}">
            <div class="food-entry__info">
              <div class="food-entry__name">${escapeHtml(e.name)}</div>
              <div class="food-entry__macros">
                <span class="food-entry__macro">P: <span>${Math.round(e.protein || 0)}g</span></span>
                <span class="food-entry__macro">C: <span>${Math.round(e.carbs || 0)}g</span></span>
                <span class="food-entry__macro">F: <span>${Math.round(e.fat || 0)}g</span></span>
              </div>
            </div>
            <div class="food-entry__calories">${(e.calories || 0).toLocaleString()}</div>
            <button class="food-entry__delete" onclick="window.app.deleteEntry('${e.id}')" title="Remove entry" aria-label="Delete ${escapeHtml(e.name)}">✕</button>
          </div>
        `;
      }

      html += `
          </div>
        </div>
      `;
    }

    dom.mealGroups.innerHTML = html;
  }

  // Weekly chart
  function renderWeeklyChart() {
    const days = getLast7Days();
    const today = getToday();
    const goal = appData.goal;

    // Find max for scaling
    let maxCal = goal;
    for (const day of days) {
      const cal = getDailyCalories(day);
      if (cal > maxCal) maxCal = cal;
    }

    // Position goal line
    const goalPct = (goal / (maxCal * 1.15)) * 100;
    dom.chartGoalLine.style.bottom = `${goalPct}%`;

    let html = '';
    for (const day of days) {
      const cal = getDailyCalories(day);
      const heightPct = maxCal > 0 ? (cal / (maxCal * 1.15)) * 100 : 0;
      const isToday = day === today;

      let barClass = 'chart-bar__fill--empty';
      if (cal > 0) {
        const ratio = cal / goal;
        if (ratio > 1) barClass = 'chart-bar__fill--over';
        else if (ratio >= 0.85) barClass = 'chart-bar__fill--near';
        else barClass = 'chart-bar__fill--under';
      }

      html += `
        <div class="chart-bar ${isToday ? 'chart-bar--today' : ''}" title="${day}: ${cal} kcal">
          <span class="chart-bar__value">${cal > 0 ? cal.toLocaleString() : ''}</span>
          <div class="chart-bar__fill ${barClass}" style="height: ${Math.max(heightPct, 3)}%"></div>
          <span class="chart-bar__label">${getDayLabel(day)}</span>
        </div>
      `;
    }

    dom.chartContainer.innerHTML = html;
  }

  // Statistics
  function renderStats() {
    const days = getLast7Days();
    let weekTotal = 0;
    let daysWithEntries = 0;

    for (const day of days) {
      const cal = getDailyCalories(day);
      weekTotal += cal;
      if (cal > 0) daysWithEntries++;
    }

    const avgDaily = daysWithEntries > 0 ? Math.round(weekTotal / daysWithEntries) : 0;

    dom.statWeekTotal.textContent = weekTotal.toLocaleString();
    dom.statAvgDaily.textContent = avgDaily.toLocaleString();

    // Most logged food
    const nameCounts = {};
    for (const e of appData.entries) {
      const name = e.name;
      nameCounts[name] = (nameCounts[name] || 0) + 1;
    }
    let topFood = '—';
    let topCount = 0;
    for (const [name, count] of Object.entries(nameCounts)) {
      if (count > topCount) {
        topCount = count;
        topFood = name;
      }
    }
    dom.statTopFood.textContent = topFood;
    dom.statTopFood.title = topCount > 0 ? `${topFood} (${topCount} times)` : '';

    // Streak — consecutive days with at least 1 entry
    let streak = 0;
    const d = new Date();
    while (true) {
      const dateStr = formatDate(d);
      const entries = getEntriesByDate(dateStr);
      if (entries.length > 0) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }
    dom.statStreak.textContent = streak;
  }

  // ──────────── Quick-Add Buttons ────────────
  function renderQuickAddButtons() {
    let html = '';
    for (const item of QUICK_ADD_ITEMS) {
      html += `
        <button class="quick-add__btn" type="button"
          data-name="${escapeHtml(item.name)}"
          data-calories="${item.calories}"
          data-protein="${item.protein}"
          data-carbs="${item.carbs}"
          data-fat="${item.fat}"
          data-meal="${item.meal}">
          ${escapeHtml(item.name)}
          <span class="quick-add__btn-cal">${item.calories} kcal</span>
        </button>
      `;
    }
    dom.quickAddButtons.innerHTML = html;
  }

  // ──────────── Full Render ────────────
  function renderAll() {
    renderHeader();
    renderDashboard();
    renderFoodLog();
    renderWeeklyChart();
    renderStats();
  }

  // ──────────── Event Handlers ────────────

  // Toggle add food panel
  function handleTogglePanel() {
    const isOpen = dom.addFoodPanel.classList.contains('add-food__panel--open');
    dom.addFoodPanel.classList.toggle('add-food__panel--open');
    dom.addFoodToggle.classList.toggle('add-food__toggle--open');
  }

  // Goal change
  function handleGoalChange() {
    const val = parseInt(dom.goalInput.value);
    if (val && val >= 100 && val <= 50000) {
      appData.goal = val;
      saveData();
      renderDashboard();
      renderWeeklyChart();
    }
  }

  // Form submission
  function handleFormSubmit(e) {
    e.preventDefault();

    const name = dom.foodName.value.trim();
    const calories = parseFloat(dom.foodCalories.value);
    const protein = parseFloat(dom.foodProtein.value) || 0;
    const carbs = parseFloat(dom.foodCarbs.value) || 0;
    const fat = parseFloat(dom.foodFat.value) || 0;
    const meal = dom.foodMeal.value;

    // Validation
    let valid = true;
    if (!name) {
      dom.foodName.classList.add('food-form__input--error');
      valid = false;
    }
    if (!calories || calories < 0) {
      dom.foodCalories.classList.add('food-form__input--error');
      valid = false;
    }
    if (!valid) {
      setTimeout(() => {
        $$('.food-form__input--error').forEach((el) => el.classList.remove('food-form__input--error'));
      }, 600);
      return;
    }

    addEntry({ name, calories, protein, carbs, fat, meal });

    // Reset form
    dom.foodForm.reset();
    dom.foodName.focus();

    showToast('success', `Added "${name}" — ${calories} kcal`);
  }

  // Add entry
  function addEntry({ name, calories, protein, carbs, fat, meal }) {
    const entry = {
      id: generateId(),
      name,
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      meal: meal || 'snack',
      date: getToday(),
    };
    appData.entries.push(entry);
    saveData();
    renderAll();

    // Pulse animation on the ring
    const ringCard = document.querySelector('.dashboard__ring-card');
    ringCard.classList.add('pulse-effect');
    setTimeout(() => ringCard.classList.remove('pulse-effect'), 700);
  }

  // Delete entry
  function deleteEntry(id) {
    const entryEl = document.querySelector(`[data-id="${id}"]`);
    if (entryEl) {
      entryEl.classList.add('food-entry--removing');
      setTimeout(() => {
        appData.entries = appData.entries.filter((e) => e.id !== id);
        saveData();
        renderAll();
      }, 300);
    } else {
      appData.entries = appData.entries.filter((e) => e.id !== id);
      saveData();
      renderAll();
    }
  }

  // Quick add
  function handleQuickAdd(e) {
    const btn = e.target.closest('.quick-add__btn');
    if (!btn) return;

    addEntry({
      name: btn.dataset.name,
      calories: parseFloat(btn.dataset.calories),
      protein: parseFloat(btn.dataset.protein),
      carbs: parseFloat(btn.dataset.carbs),
      fat: parseFloat(btn.dataset.fat),
      meal: btn.dataset.meal,
    });

    showToast('success', `Quick-added "${btn.dataset.name}"`);
  }

  // Toggle meal group
  function toggleMealGroup(headerEl) {
    const group = headerEl.closest('.meal-group');
    group.classList.toggle('meal-group--open');
  }

  // ──────────── Data Management ────────────

  function exportData() {
    const dataStr = JSON.stringify(appData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calorieflow-backup-${getToday()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('success', 'Data exported successfully');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const parsed = JSON.parse(e.target.result);
        if (parsed && typeof parsed.goal === 'number' && Array.isArray(parsed.entries)) {
          appData = {
            goal: parsed.goal,
            entries: parsed.entries,
          };
          saveData();
          renderAll();
          showToast('success', `Imported ${parsed.entries.length} entries`);
        } else {
          showToast('error', 'Invalid file format');
        }
      } catch (err) {
        showToast('error', 'Failed to parse JSON file');
      }
    };
    reader.readAsText(file);
  }

  function clearAllData() {
    showModal({
      icon: '⚠️',
      title: 'Clear All Data?',
      text: 'This will permanently delete all your food entries and reset your calorie goal. This action cannot be undone.',
      onConfirm: () => {
        appData = { goal: 2000, entries: [] };
        saveData();
        renderAll();
        showToast('success', 'All data cleared');
      },
    });
  }

  // ──────────── Modal ────────────
  let modalConfirmCallback = null;

  function showModal({ icon, title, text, onConfirm }) {
    dom.modalIcon.textContent = icon || '⚠️';
    dom.modalTitle.textContent = title || 'Are you sure?';
    dom.modalText.textContent = text || 'This action cannot be undone.';
    modalConfirmCallback = onConfirm;
    dom.modalOverlay.classList.add('modal-overlay--visible');
  }

  function hideModal() {
    dom.modalOverlay.classList.remove('modal-overlay--visible');
    modalConfirmCallback = null;
  }

  // ──────────── Toast ────────────
  let toastTimeout;

  function showToast(type, message) {
    clearTimeout(toastTimeout);
    dom.toastIcon.textContent = type === 'success' ? '✅' : '❌';
    dom.toastText.textContent = message;
    dom.toast.className = `toast toast--${type} toast--visible`;
    toastTimeout = setTimeout(() => {
      dom.toast.classList.remove('toast--visible');
    }, 3000);
  }

  // ──────────── Utilities ────────────
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ──────────── Event Listeners ────────────
  function bindEvents() {
    // Toggle add food panel
    dom.addFoodToggle.addEventListener('click', handleTogglePanel);

    // Goal change
    dom.goalInput.addEventListener('change', handleGoalChange);
    dom.goalInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleGoalChange();
        dom.goalInput.blur();
      }
    });

    // Form submit
    dom.foodForm.addEventListener('submit', handleFormSubmit);

    // Remove error styles on input
    dom.foodForm.querySelectorAll('.food-form__input').forEach((input) => {
      input.addEventListener('input', () => {
        input.classList.remove('food-form__input--error');
      });
    });

    // Quick add buttons
    dom.quickAddButtons.addEventListener('click', handleQuickAdd);

    // Export
    dom.exportBtn.addEventListener('click', exportData);

    // Import
    dom.importBtn.addEventListener('click', () => dom.importFileInput.click());
    dom.importFileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        importData(e.target.files[0]);
        e.target.value = '';
      }
    });

    // Clear
    dom.clearBtn.addEventListener('click', clearAllData);

    // Modal
    dom.modalCancel.addEventListener('click', hideModal);
    dom.modalConfirm.addEventListener('click', () => {
      if (modalConfirmCallback) modalConfirmCallback();
      hideModal();
    });
    dom.modalOverlay.addEventListener('click', (e) => {
      if (e.target === dom.modalOverlay) hideModal();
    });

    // Keyboard ESC to close modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        hideModal();
        // Also close add food panel
        dom.addFoodPanel.classList.remove('add-food__panel--open');
        dom.addFoodToggle.classList.remove('add-food__toggle--open');
      }
    });
  }

  // ──────────── Expose global API ────────────
  window.app = {
    deleteEntry,
    toggleMealGroup,
  };

  // ──────────── Init ────────────
  function init() {
    loadData();
    renderQuickAddButtons();
    renderAll();
    bindEvents();
  }

  // Start the app
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
