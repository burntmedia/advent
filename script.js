const promptsTemplate = document.getElementById('prompts-data');
const prompts = JSON.parse(promptsTemplate.innerHTML.trim());
const calendarGrid = document.getElementById('calendar-grid');
const modal = document.getElementById('day-modal');
const confettiContainer = document.getElementById('confetti-container');
const progressCount = document.getElementById('progress-count');
const resetButton = document.getElementById('reset-progress');
const closeModalButton = document.getElementById('close-modal');
const backToCalendarButton = document.getElementById('back-to-calendar');
const completeDayButton = document.getElementById('complete-day');
const shareDayButton = document.getElementById('share-day');
const modalNumber = document.getElementById('day-modal-title');
const modalTheme = document.getElementById('day-modal-theme');
const modalPrompt = document.getElementById('day-modal-prompt');
const modalAction = document.getElementById('day-modal-action');

const STORAGE_KEY = 'pff-advent-progress';
let currentDay = null;

function getStoredProgress() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch (error) {
    console.error('Unable to read progress from storage', error);
    return {};
  }
}

function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (error) {
    console.error('Unable to save progress', error);
  }
}

let progress = getStoredProgress();

function getLondonDate() {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/London',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  const parts = formatter.format(new Date()).split('-');
  return {
    year: Number(parts[0]),
    month: Number(parts[1]),
    day: Number(parts[2])
  };
}

function isDayUnlocked(dayNumber) {
  const today = getLondonDate();
  if (dayNumber === 1) {
    return true;
  }

  if (today.month > 12) {
    return true;
  }

  if (today.month < 12) {
    return false;
  }

  if (today.month === 12 && today.day >= dayNumber) {
    return true;
  }

  return false;
}

function isToday(dayNumber) {
  const today = getLondonDate();
  return today.month === 12 && today.day === dayNumber;
}

function updateProgressDisplay() {
  const completed = Object.keys(progress).length;
  progressCount.textContent = `${completed}/24 completed`;
}

function renderCalendar() {
  calendarGrid.innerHTML = '';
  prompts.forEach(({ day, title }) => {
    const tile = document.createElement('button');
    tile.className = 'calendar__tile';
    tile.setAttribute('type', 'button');
    tile.dataset.day = day;
    tile.setAttribute('aria-label', `Day ${day}: ${title}`);

    const number = document.createElement('span');
    number.className = 'calendar__tile-number';
    number.textContent = day;

    const label = document.createElement('span');
    label.className = 'calendar__tile-label';
    label.textContent = title;

    if (isToday(day)) {
      tile.classList.add('calendar__tile--today');
    }

    if (progress[day]) {
      tile.classList.add('calendar__tile--complete');
      tile.setAttribute('data-complete', 'true');
    }

    const unlocked = isDayUnlocked(day);
    if (!unlocked) {
      tile.classList.add('calendar__tile--locked');
      tile.setAttribute('aria-disabled', 'true');
      tile.disabled = true;
    }

    tile.append(number, label);

    if (unlocked) {
      tile.addEventListener('click', () => openDay(day));
    }

    calendarGrid.appendChild(tile);
  });
  updateProgressDisplay();
}

function openDay(dayNumber) {
  const prompt = prompts.find((item) => item.day === dayNumber);
  if (!prompt) {
    return;
  }
  currentDay = dayNumber;
  modalNumber.textContent = `Day ${prompt.day}`;
  modalTheme.textContent = prompt.title;
  modalPrompt.textContent = prompt.prompt;
  modalAction.textContent = prompt.action;
  const completed = Boolean(progress[dayNumber]);
  completeDayButton.disabled = completed;
  completeDayButton.textContent = completed ? 'Completed' : 'Mark complete';
  modal.hidden = false;
  modal.dataset.visible = 'true';
  modal.focus();
}

function closeModal() {
  modal.hidden = true;
  modal.dataset.visible = 'false';
  currentDay = null;
}

function handleCompleteDay() {
  if (currentDay == null) {
    return;
  }
  progress[currentDay] = true;
  saveProgress(progress);
  renderCalendar();
  completeDayButton.disabled = true;
  completeDayButton.textContent = 'Completed';
  launchConfetti();
}

function handleShareDay() {
  if (currentDay == null) {
    return;
  }
  const prompt = prompts.find((item) => item.day === currentDay);
  if (!prompt) {
    return;
  }
  const message = `Day ${prompt.day} – ${prompt.title}\n${prompt.prompt}\nTry this together: ${prompt.action}`;

  if (navigator.share) {
    navigator.share({
      title: `PfF Advent Day ${prompt.day}`,
      text: message
    }).catch(() => {
      /* User cancelled share */
    });
  } else if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(message).then(() => {
      shareDayButton.textContent = 'Copied!';
      setTimeout(() => {
        shareDayButton.textContent = 'Share prompt';
      }, 2000);
    }).catch(() => {
      alert('Unable to copy the prompt. You can press and hold to select the text.');
    });
  } else {
    alert('Sharing is not available on this device.');
  }
}

function handleResetProgress() {
  if (!confirm('Reset your advent progress?')) {
    return;
  }
  progress = {};
  saveProgress(progress);
  renderCalendar();
}

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function launchConfetti() {
  if (prefersReducedMotion()) {
    return;
  }
  const colors = ['#3f94d7', '#a2c31c', '#f7d267', '#ffffff'];
  const pieces = 80;
  for (let i = 0; i < pieces; i += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti__piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDelay = `${Math.random() * 0.4}s`;
    piece.style.transform = `translateY(-20vh) rotate(${Math.random() * 90}deg)`;
    confettiContainer.appendChild(piece);
    setTimeout(() => {
      piece.remove();
    }, 2000);
  }
}

function init() {
  renderCalendar();

  const today = getLondonDate();
  if (today.month === 12) {
    launchConfetti();
  }

  calendarGrid.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      const target = event.target;
      if (target instanceof HTMLButtonElement && !target.disabled) {
        event.preventDefault();
        const day = Number(target.dataset.day);
        openDay(day);
      }
    }
  });

  closeModalButton.addEventListener('click', closeModal);
  backToCalendarButton.addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal.dataset.visible === 'true') {
      closeModal();
    }
  });

  completeDayButton.addEventListener('click', handleCompleteDay);
  shareDayButton.addEventListener('click', handleShareDay);
  resetButton.addEventListener('click', handleResetProgress);
}

init();
