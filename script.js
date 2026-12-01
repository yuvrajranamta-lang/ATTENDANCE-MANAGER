'use strict';

const STORAGE_KEY = 'studentAttendanceManager.students.v1';

const addStudentForm = document.getElementById('addStudentForm');
const studentNameInput = document.getElementById('studentName');
const studentList = document.getElementById('studentList');
const emptyState = document.getElementById('emptyState');
const formMessage = document.getElementById('formMessage');
const clearAllButton = document.getElementById('clearAllButton');
const filterButtons = document.querySelectorAll('[data-filter]');

const totalCount = document.getElementById('totalCount');
const presentCount = document.getElementById('presentCount');
const absentCount = document.getElementById('absentCount');
const unmarkedCount = document.getElementById('unmarkedCount');
const rosterCount = document.getElementById('rosterCount');

let students = loadStudents();
let currentFilter = 'all';

function loadStudents() {
  try {
    const savedStudents = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(savedStudents)) return [];

    // Keep only valid records so damaged or unrelated saved data cannot break the app.
    return savedStudents.filter((student) =>
      student && typeof student.id === 'string' &&
      typeof student.name === 'string' &&
      ['present', 'absent', 'unmarked'].includes(student.status)
    );
  } catch (error) {
    return [];
  }
}

function saveStudents() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
  } catch (error) {
    formMessage.textContent = 'Your browser could not save changes on this device.';
  }
}

function makeId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('');
}

function updateSummary() {
  const present = students.filter((student) => student.status === 'present').length;
  const absent = students.filter((student) => student.status === 'absent').length;
  const unmarked = students.length - present - absent;

  totalCount.textContent = students.length;
  presentCount.textContent = present;
  absentCount.textContent = absent;
  unmarkedCount.textContent = unmarked;
  rosterCount.textContent = `${students.length} ${students.length === 1 ? 'student' : 'students'}`;
}

function getVisibleStudents() {
  if (currentFilter === 'all') return students;
  return students.filter((student) => student.status === currentFilter);
}

function createStudentRow(student) {
  const row = document.createElement('article');
  row.className = 'student-row';

  const info = document.createElement('div');
  info.className = 'student-info';

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = getInitials(student.name) || '?';

  const textWrap = document.createElement('div');
  textWrap.style.minWidth = '0';

  const name = document.createElement('div');
  name.className = 'student-name';
  name.textContent = student.name;

  const status = document.createElement('div');
  status.className = `student-status ${student.status === 'unmarked' ? '' : student.status}`.trim();
  status.textContent = student.status === 'unmarked'
    ? 'Not marked yet'
    : student.status.charAt(0).toUpperCase() + student.status.slice(1);

  textWrap.append(name, status);
  info.append(avatar, textWrap);

  const actions = document.createElement('div');
  actions.className = 'row-actions';

  const presentButton = document.createElement('button');
  presentButton.type = 'button';
  presentButton.className = `action-button present-action ${student.status === 'present' ? 'selected' : ''}`;
  presentButton.textContent = '✓ Present';
  presentButton.setAttribute('aria-pressed', String(student.status === 'present'));
  presentButton.addEventListener('click', () => setAttendance(student.id, 'present'));

  const absentButton = document.createElement('button');
  absentButton.type = 'button';
  absentButton.className = `action-button absent-action ${student.status === 'absent' ? 'selected' : ''}`;
  absentButton.textContent = '× Absent';
  absentButton.setAttribute('aria-pressed', String(student.status === 'absent'));
  absentButton.addEventListener('click', () => setAttendance(student.id, 'absent'));

  const removeButton = document.createElement('button');
  removeButton.type = 'button';
  removeButton.className = 'remove-button';
  removeButton.textContent = '×';
  removeButton.setAttribute('aria-label', `Remove ${student.name}`);
  removeButton.title = 'Remove student';
  removeButton.addEventListener('click', () => removeStudent(student.id));

  actions.append(presentButton, absentButton, removeButton);
  row.append(info, actions);
  return row;
}

function renderStudents() {
  // Rebuild the list from the current data so every count and button stays in sync.
  studentList.replaceChildren();
  const visibleStudents = getVisibleStudents();

  if (visibleStudents.length === 0) {
    const noMatches = students.length > 0 && currentFilter !== 'all';
    const state = emptyState.cloneNode(true);
    state.id = 'emptyStateMessage';
    state.querySelector('h4').textContent = noMatches ? 'No students in this filter' : 'No students added yet';
    state.querySelector('p').textContent = noMatches
      ? 'Try another filter to see the rest of your class.'
      : 'Enter a student’s name above and select Add student to begin.';
    studentList.append(state);
  } else {
    visibleStudents.forEach((student) => studentList.append(createStudentRow(student)));
  }

  updateSummary();
}

function setAttendance(studentId, status) {
  students = students.map((student) =>
    student.id === studentId ? { ...student, status } : student
  );
  saveStudents();
  formMessage.textContent = '';
  renderStudents();
}

function removeStudent(studentId) {
  students = students.filter((student) => student.id !== studentId);
  saveStudents();
  formMessage.textContent = '';
  renderStudents();
}

addStudentForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = studentNameInput.value.trim().replace(/\s+/g, ' ');

  if (!name) {
    formMessage.textContent = 'Please enter a student name.';
    studentNameInput.focus();
    return;
  }

  const alreadyExists = students.some(
    (student) => student.name.toLocaleLowerCase() === name.toLocaleLowerCase()
  );
  if (alreadyExists) {
    formMessage.textContent = 'This student is already in the list.';
    studentNameInput.focus();
    return;
  }

  students.push({ id: makeId(), name, status: 'unmarked' });
  saveStudents();
  studentNameInput.value = '';
  formMessage.textContent = `${name} added successfully.`;
  renderStudents();
  studentNameInput.focus();
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const isActive = filterButton === button;
      filterButton.classList.toggle('active', isActive);
      filterButton.setAttribute('aria-pressed', String(isActive));
    });
    renderStudents();
  });
});

clearAllButton.addEventListener('click', () => {
  if (students.length === 0) return;
  const confirmed = window.confirm('Remove all students and clear the attendance list?');
  if (!confirmed) return;

  students = [];
  currentFilter = 'all';
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === 'all';
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
  saveStudents();
  formMessage.textContent = 'The student list has been cleared.';
  renderStudents();
});

const todayDate = document.getElementById('todayDate');
todayDate.textContent = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
}).format(new Date());

renderStudents();
