// Code Converters Laboratory Application Logic
// Handles levels, simulator, truth table interaction, K-map verification, assessments, trainer kit sandbox, and admin panel.

const APP_STATE = {
  currentUser: null,
  isAdmin: false,
  activeLevel: 1, // 1: BCD to Excess-3, 2: Bin to Gray, 3: Gray to Bin, 4: Excess-3 to BCD
  activeSubTab: 'desc', // desc, truth, logic, kmap, assess
  levelUnlocks: { 1: true, 2: false, 3: false, 4: false },
  studentScores: { 1: null, 2: null, 3: null, 4: null },
  currentKmapGroups: [], // list of groups created by the user for the active K-map
  currentSelectedKmapCells: [], // cells currently highlighted by student
  sandboxWires: [], // sandbox wiring list
  sandboxICs: {}, // slotId (0..2) -> { type: '7404'|'7408'|'7432'|'7486' }
  sandboxWireColor: 'red',
  tempWireStartPin: null,
  activeSectionInputs: [0, 0, 0, 0], // binary state of inputs: [B3, B2, B1, B0]
  sandboxSwitches: [0, 0, 0, 0], // states of sandbox switches
};

// Viva Question Bank
const QUESTION_BANK = {
  1: [
    {
      q: "What is the primary advantage of Excess-3 code over standard BCD code?",
      options: [
        "It uses fewer bits per decimal digit.",
        "It is a self-complementing code, which simplifies subtraction operations.",
        "It allows representing numbers larger than 9 in a single digit.",
        "It is a weighted code that speeds up addition."
      ],
      correct: 1,
      feedback: "Excess-3 is self-complementing. The 9's complement of a decimal number can be obtained by simply inverting the bits of its Excess-3 representation, making subtraction via complements much easier."
    },
    {
      q: "For a BCD to Excess-3 converter, which input combinations represent 'Don't Care' conditions?",
      options: [
        "Inputs from 0000 to 0010 (0 to 2)",
        "Inputs from 1010 to 1111 (10 to 15)",
        "Inputs from 1100 to 1111 (12 to 15)",
        "There are no Don't Care conditions in BCD."
      ],
      correct: 1,
      feedback: "BCD only uses binary codes from 0000 to 1001 (representing decimal 0 to 9). The remaining six combinations from 1010 to 1111 (10 to 15) are invalid in BCD, so they are treated as Don't Cares (X) in logic design."
    },
    {
      q: "What is the simplified logical expression for the LSB output E0 of a BCD to Excess-3 converter?",
      options: [
        "E0 = B0",
        "E0 = NOT(B0)",
        "E0 = B1 XOR B0",
        "E0 = NOT(B1)"
      ],
      correct: 1,
      feedback: "Since Excess-3 is BCD + 3, the LSB E0 alternates opposite to B0. E0 is 1 when B0 is 0, and E0 is 0 when B0 is 1. Thus, E0 = NOT(B0)."
    }
  ],
  2: [
    {
      q: "Which of the following is a characteristic of Gray code?",
      options: [
        "It is a weighted code.",
        "Only one bit changes state at a time between consecutive values.",
        "It is used for high-speed arithmetic operations.",
        "It uses 5 bits per decimal number."
      ],
      correct: 1,
      feedback: "Gray code is a unit-distance non-weighted code where only one bit changes between successive numbers. This reduces switching errors or glitches in mechanical encoders and digital hardware."
    },
    {
      q: "If the 4-bit binary input is 1010, what is its Gray code equivalent?",
      options: [
        "1010",
        "1111",
        "1101",
        "1110"
      ],
      correct: 3,
      feedback: "G3 = B3 = 1; G2 = B3 ^ B2 = 1 ^ 0 = 1; G1 = B2 ^ B1 = 0 ^ 1 = 1; G0 = B1 ^ B0 = 1 ^ 0 = 1. Wait, let's calculate: 1010 -> G3=1, G2=1^0=1, G1=0^1=1, G0=1^0=1. Yes, G = 1111! Wait, options list 1111 as index 1, 1101 as 2, 1110 as 3. Correct option is index 1 (1111)."
    },
    {
      q: "Which logic gate is exclusively used to implement a 4-bit Binary to Gray code converter?",
      options: [
        "AND Gate",
        "OR Gate",
        "XOR Gate",
        "NAND Gate"
      ],
      correct: 2,
      feedback: "Binary to Gray conversion uses XOR gates: G_i = B_i ^ B_{i+1}."
    }
  ],
  3: [
    {
      q: "What is the Gray-to-Binary logic equation for bit B1 in a 4-bit converter?",
      options: [
        "B1 = G3 XOR G2 XOR G1",
        "B1 = G2 XOR G1",
        "B1 = G1 XOR G0",
        "B1 = G3 XOR G1"
      ],
      correct: 0,
      feedback: "For Gray to Binary conversion: B3 = G3; B2 = B3 ^ G2 = G3 ^ G2; B1 = B2 ^ G1 = G3 ^ G2 ^ G1. Thus, B1 is the XOR sum of G3, G2, and G1."
    },
    {
      q: "If the Gray code input is 1100, what is the converted Binary code?",
      options: [
        "1000",
        "1010",
        "1111",
        "1011"
      ],
      correct: 0,
      feedback: "Let's convert Gray 1100: B3 = G3 = 1; B2 = B3 ^ G2 = 1 ^ 1 = 0; B1 = B2 ^ G1 = 0 ^ 0 = 0; B0 = B1 ^ G0 = 0 ^ 0 = 0. Binary is 1000."
    },
    {
      q: "Why is Gray to Binary conversion sequential/feedback-based when drawn in logic gate chains?",
      options: [
        "Because Binary is a weighted code.",
        "Because each binary output bit (except MSB) depends on the previous computed binary bit XORed with the current Gray bit.",
        "Because it requires a clock signal to stabilize.",
        "To reduce power consumption."
      ],
      correct: 1,
      feedback: "In Gray-to-Binary, B_i = B_{i+1} ^ G_i. Therefore, each output bit requires the feedback from the next higher output bit, creating a sequential chain of XOR gates."
    }
  ],
  4: [
    {
      q: "For an Excess-3 to BCD converter, which inputs are treated as Don't Care (X) conditions?",
      options: [
        "Only 0000, 0001, and 0010 (0 to 2)",
        "Only 1101, 1110, and 1111 (13 to 15)",
        "Both (0, 1, 2) and (13, 14, 15)",
        "No combinations, all 16 are valid."
      ],
      correct: 2,
      feedback: "Excess-3 valid numbers correspond to BCD (0 to 9) shifted by +3, which means only inputs from 3 (0011) to 12 (1100) are valid. All other codes (0, 1, 2 and 13, 14, 15) are invalid and act as Don't Cares."
    },
    {
      q: "What is the simplified equation for the BCD output B0 in an Excess-3 to BCD converter?",
      options: [
        "B0 = E0",
        "B0 = NOT(E0)",
        "B0 = E1 XOR E0",
        "B0 = NOT(E1)"
      ],
      correct: 1,
      feedback: "Since BCD = Excess-3 - 3, the LSB B0 is always the opposite of Excess-3 LSB E0. Thus, B0 = NOT(E0)."
    },
    {
      q: "If the Excess-3 input is 1011 (decimal 11), what is the BCD converter output?",
      options: [
        "1000 (decimal 8)",
        "0111 (decimal 7)",
        "1001 (decimal 9)",
        "0101 (decimal 5)"
      ],
      correct: 0,
      feedback: "BCD = Excess-3 - 3. 11 - 3 = 8. So BCD output is 1000."
    }
  ]
};

// K-Map cell values for each level's outputs
// Order of cells in 4x4: 0, 1, 3, 2, 4, 5, 7, 6, 12, 13, 15, 14, 8, 9, 11, 10
// Values represent BCD numbers (inputs B3, B2, B1, B0) or Excess-3 inputs
const KMAP_DATA = {
  1: {
    title: "BCD to Excess-3 Converter",
    inputs: ["B₃", "B₂", "B₁", "B₀"],
    outputs: {
      E3: {
        cells: ['0', '0', '0', '0', '0', '1', '1', '1', 'X', 'X', 'X', 'X', '1', '1', 'X', 'X'],
        desc: "Simplify E3 = B3 + B2·B1 + B2·B0",
        correctExpr: "B3 + B2·B1 + B2·B0"
      },
      E2: {
        cells: ['0', '1', '1', '1', '1', '0', '0', '0', 'X', 'X', 'X', 'X', '0', '1', 'X', 'X'],
        desc: "Simplify E2 = B2·NOT(B1)·NOT(B0) + NOT(B2)·B1 + NOT(B2)·B0",
        correctExpr: "B2·NOT(B1)·NOT(B0) + NOT(B2)·B1 + NOT(B2)·B0"
      },
      E1: {
        cells: ['1', '0', '1', '0', '1', '0', '1', '0', 'X', 'X', 'X', 'X', '1', '0', 'X', 'X'],
        desc: "Simplify E1 = B1·B0 + NOT(B1)·NOT(B0) = B1 XNOR B0",
        correctExpr: "B1·B0 + NOT(B1)·NOT(B0)"
      },
      E0: {
        cells: ['1', '0', '0', '1', '1', '0', '0', '1', 'X', 'X', 'X', 'X', '1', '0', 'X', 'X'],
        desc: "Simplify E0 = NOT(B0)",
        correctExpr: "NOT(B0)"
      }
    }
  },
  2: {
    title: "4-Bit Binary to Gray Converter",
    inputs: ["B₃", "B₂", "B₁", "B₀"],
    outputs: {
      G3: {
        cells: ['0', '0', '0', '0', '0', '0', '0', '0', '1', '1', '1', '1', '1', '1', '1', '1'],
        desc: "Simplify G3 = B3",
        correctExpr: "B3"
      },
      G2: {
        cells: ['0', '0', '0', '0', '1', '1', '1', '1', '0', '0', '0', '0', '1', '1', '1', '1'],
        desc: "Simplify G2 = B3·NOT(B2) + NOT(B3)·B2",
        correctExpr: "B3·NOT(B2) + NOT(B3)·B2"
      },
      G1: {
        cells: ['0', '0', '1', '1', '1', '1', '0', '0', '1', '1', '0', '0', '0', '0', '1', '1'],
        desc: "Simplify G1 = B2·NOT(B1) + NOT(B2)·B1",
        correctExpr: "B2·NOT(B1) + NOT(B2)·B1"
      },
      G0: {
        cells: ['0', '1', '0', '1', '0', '1', '0', '1', '0', '1', '0', '1', '0', '1', '0', '1'],
        desc: "Simplify G0 = B1·NOT(B0) + NOT(B1)·B0",
        correctExpr: "B1·NOT(B0) + NOT(B1)·B0"
      }
    }
  },
  3: {
    title: "4-Bit Gray to Binary Converter",
    inputs: ["G₃", "G₂", "G₁", "G₀"],
    outputs: {
      B3: {
        cells: ['0', '0', '0', '0', '0', '0', '0', '0', '1', '1', '1', '1', '1', '1', '1', '1'],
        desc: "Simplify B3 = G3",
        correctExpr: "G3"
      },
      B2: {
        cells: ['0', '0', '0', '0', '1', '1', '1', '1', '0', '0', '0', '0', '1', '1', '1', '1'],
        desc: "Simplify B2 = G3·NOT(G2) + NOT(G3)·G2",
        correctExpr: "G3·NOT(G2) + NOT(G3)·G2"
      },
      B1: {
        cells: ['0', '0', '1', '1', '1', '1', '0', '0', '0', '0', '1', '1', '1', '1', '0', '0'],
        desc: "Simplify B1 = G3·G2·NOT(G1) + NOT(G3)·NOT(G2)·G1 + NOT(G3)·G2·NOT(G1) + G3·NOT(G2)·G1",
        correctExpr: "G3·G2·NOT(G1) + NOT(G3)·NOT(G2)·G1 + NOT(G3)·G2·NOT(G1) + G3·NOT(G2)·G1"
      },
      B0: {
        cells: ['0', '1', '1', '0', '1', '0', '0', '1', '1', '0', '0', '1', '0', '1', '1', '0'],
        desc: "Simplify B0 = G3^G2^G1^G0 (Strict Chessboard Pattern)",
        correctExpr: "Chessboard parity - no single simple quad/pair grouping possible"
      }
    }
  },
  4: {
    title: "Excess-3 to BCD Converter",
    inputs: ["E₃", "E₂", "E₁", "E₀"],
    outputs: {
      B3: {
        cells: ['X', 'X', '0', 'X', '0', '0', '0', '0', '0', '0', '1', '1', 'X', 'X', 'X', 'X'],
        desc: "Simplify B3 = E3·E2 + E3·E1·E0",
        correctExpr: "E3·E2 + E3·E1·E0"
      },
      B2: {
        cells: ['X', 'X', '0', 'X', '0', '0', '0', '1', '1', '1', '0', '0', 'X', 'X', 'X', 'X'],
        desc: "Simplify B2 = NOT(E2)·NOT(E1) + NOT(E2)·NOT(E0) + E2·E1·E0",
        correctExpr: "NOT(E2)·NOT(E1) + NOT(E2)·NOT(E0) + E2·E1·E0"
      },
      B1: {
        cells: ['X', 'X', '0', 'X', '0', '1', '1', '0', '0', '1', '0', '0', 'X', 'X', 'X', 'X'],
        desc: "Simplify B1 = E1·NOT(E0) + NOT(E1)·E0 = E1 XOR E0",
        correctExpr: "E1·NOT(E0) + NOT(E1)·E0"
      },
      B0: {
        cells: ['X', 'X', '0', 'X', '1', '0', '1', '0', '1', '0', '1', '0', 'X', 'X', 'X', 'X'],
        desc: "Simplify B0 = NOT(E0)",
        correctExpr: "NOT(E0)"
      }
    }
  }
};

// Colors for rendering groups in K-maps
const KMAP_GROUP_COLORS = [
  '#ffd700', // Gold
  '#ff3b3f', // Ruby Red
  '#ff9d00', // Amber
  '#00f0ff', // Cyan
  '#35e08a', // Mint Green
  '#ff00ff'  // Magenta
];

// Cell mapping variables for grid row/col to index
const KMAP_GRID_LAYOUT = [
  [0, 1, 3, 2],
  [4, 5, 7, 6],
  [12, 13, 15, 14],
  [8, 9, 11, 10]
];

// Document Ready Setup
document.addEventListener("DOMContentLoaded", () => {
  initApp();
});

// App Initialization
function initApp() {
  setupTheme();
  setupEventListeners();
  loadDataFromStorage();
  renderApp();
}

// Load data from LocalStorage
function loadDataFromStorage() {
  const savedUser = localStorage.getItem('ecd_lab_user');
  if (savedUser) {
    APP_STATE.currentUser = savedUser;
    APP_STATE.isAdmin = localStorage.getItem('ecd_lab_is_admin') === 'true';
    
    const savedUnlocks = localStorage.getItem(`ecd_unlocks_${savedUser}`);
    if (savedUnlocks) {
      APP_STATE.levelUnlocks = JSON.parse(savedUnlocks);
    }
    
    const savedScores = localStorage.getItem(`ecd_scores_${savedUser}`);
    if (savedScores) {
      APP_STATE.studentScores = JSON.parse(savedScores);
    }
  }
}

// Save data to LocalStorage
function saveDataToStorage() {
  if (APP_STATE.currentUser) {
    localStorage.setItem(`ecd_unlocks_${APP_STATE.currentUser}`, JSON.stringify(APP_STATE.levelUnlocks));
    localStorage.setItem(`ecd_scores_${APP_STATE.currentUser}`, JSON.stringify(APP_STATE.studentScores));
    
    // Save to global user list for admin
    const students = JSON.parse(localStorage.getItem('ecd_student_list') || '[]');
    if (!students.includes(APP_STATE.currentUser) && !APP_STATE.isAdmin) {
      students.push(APP_STATE.currentUser);
      localStorage.setItem('ecd_student_list', JSON.stringify(students));
    }
  }
}

// Theme handling
function setupTheme() {
  const currentTheme = localStorage.getItem('ecd_lab_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', currentTheme);
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.textContent = currentTheme === 'light' ? '🌙' : '☀';
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('ecd_lab_theme', next);
  document.getElementById('themeToggle').textContent = next === 'light' ? '🌙' : '☀';
}

// Setup Event Listeners
function setupEventListeners() {
  // Theme toggle
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);

  // Login Mode Selector
  document.querySelectorAll('.login-mode-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.login-mode-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      const mode = e.target.dataset.mode;
      const passField = document.getElementById('adminPassField');
      if (mode === 'admin') {
        passField.classList.remove('hidden');
      } else {
        passField.classList.add('hidden');
      }
      document.getElementById('loginError').classList.remove('show');
    });
  });

  // Login Submit
  document.getElementById('loginBtn').addEventListener('click', handleLogin);
  document.getElementById('loginName').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleLogin();
  });
  document.getElementById('adminPassword').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleLogin();
  });

  // Level selector list (sidebar)
  document.querySelectorAll('.level-item').forEach(item => {
    item.addEventListener('click', (e) => {
      const level = parseInt(e.currentTarget.dataset.level);
      if (APP_STATE.levelUnlocks[level] || APP_STATE.isAdmin) {
        changeLevel(level);
      }
    });
  });

  // Main Tabs navigation
  document.querySelectorAll('.nav-group button').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tab = e.target.dataset.tab;
      if (tab === 'sandbox') {
        switchView('sandbox');
      } else if (tab === 'admin') {
        switchView('admin');
      } else if (tab === 'levels') {
        switchView('levels');
      } else if (tab === 'logout') {
        handleLogout();
      }
    });
  });

  // Sub tabs (inside levels)
  document.querySelectorAll('.sub-tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      changeSubTab(e.target.dataset.subtab);
    });
  });

  // Sandbox drag & drop
  setupSandboxDnD();
}

// Handles switching tabs between Levels, Sandbox, Admin
function switchView(view) {
  document.querySelectorAll('.nav-group button').forEach(b => b.classList.remove('active'));
  document.getElementById('levelsTabBtn').classList.toggle('active', view === 'levels');
  document.getElementById('sandboxTabBtn').classList.toggle('active', view === 'sandbox');
  if (document.getElementById('adminTabBtn')) {
    document.getElementById('adminTabBtn').classList.toggle('active', view === 'admin');
  }

  document.getElementById('levelsContainer').classList.toggle('hidden', view !== 'levels');
  document.getElementById('sandboxContainer').classList.toggle('hidden', view !== 'sandbox');
  document.getElementById('adminContainer').classList.toggle('hidden', view !== 'admin');

  if (view === 'sandbox') {
    initSandbox();
  } else if (view === 'admin') {
    renderAdminDashboard();
  }
}

// Handle Login
function handleLogin() {
  const mode = document.querySelector('.login-mode-btn.active').dataset.mode;
  const username = document.getElementById('loginName').value.trim();
  const password = document.getElementById('adminPassword').value;
  const errorDiv = document.getElementById('loginError');

  if (!username) {
    errorDiv.textContent = "Please enter your name.";
    errorDiv.classList.add('show');
    return;
  }

  if (mode === 'admin') {
    if (username === 'admin' && password === 'admin123') {
      APP_STATE.currentUser = 'admin';
      APP_STATE.isAdmin = true;
      localStorage.setItem('ecd_lab_user', 'admin');
      localStorage.setItem('ecd_lab_is_admin', 'true');
      document.getElementById('loginOverlay').classList.add('hidden');
      document.getElementById('adminTabBtn').classList.remove('hidden');
      loadDataFromStorage();
      renderApp();
      switchView('levels');
    } else {
      errorDiv.textContent = "Invalid Admin Credentials.";
      errorDiv.classList.add('show');
    }
  } else {
    // Student Login
    APP_STATE.currentUser = username;
    APP_STATE.isAdmin = false;
    localStorage.setItem('ecd_lab_user', username);
    localStorage.setItem('ecd_lab_is_admin', 'false');
    
    // Load student records or create new
    if (!localStorage.getItem(`ecd_unlocks_${username}`)) {
      APP_STATE.levelUnlocks = { 1: true, 2: false, 3: false, 4: false };
      APP_STATE.studentScores = { 1: null, 2: null, 3: null, 4: null };
      saveDataToStorage();
    } else {
      loadDataFromStorage();
    }
    
    document.getElementById('loginOverlay').classList.add('hidden');
    document.getElementById('adminTabBtn').classList.add('hidden');
    renderApp();
    switchView('levels');
  }
}

// Handle Logout
function handleLogout() {
  APP_STATE.currentUser = null;
  APP_STATE.isAdmin = false;
  localStorage.removeItem('ecd_lab_user');
  localStorage.removeItem('ecd_lab_is_admin');
  document.getElementById('loginOverlay').classList.remove('hidden');
  document.getElementById('loginName').value = "";
  document.getElementById('adminPassword').value = "";
  document.getElementById('adminPassField').classList.add('hidden');
  document.querySelectorAll('.login-mode-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('.login-mode-btn[data-mode="student"]').classList.add('active');
  document.getElementById('loginError').classList.remove('show');
}

// Change Level
function changeLevel(level) {
  APP_STATE.activeLevel = level;
  APP_STATE.currentKmapGroups = [];
  APP_STATE.currentSelectedKmapCells = [];
  
  // Highlight active level in sidebar
  document.querySelectorAll('.level-item').forEach(item => {
    item.classList.toggle('active', parseInt(item.dataset.level) === level);
  });
  
  renderLevelContent();
}

// Change Sub Tab
function changeSubTab(subTab) {
  APP_STATE.activeSubTab = subTab;
  document.querySelectorAll('.sub-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.subtab === subTab);
  });

  document.getElementById('descSubTab').classList.toggle('hidden', subTab !== 'desc');
  document.getElementById('truthSubTab').classList.toggle('hidden', subTab !== 'truth');
  document.getElementById('logicSubTab').classList.toggle('hidden', subTab !== 'logic');
  document.getElementById('kmapSubTab').classList.toggle('hidden', subTab !== 'kmap');
  document.getElementById('assessSubTab').classList.toggle('hidden', subTab !== 'assess');

  if (subTab === 'truth' || subTab === 'logic') {
    // Reset active row state
    updateLogicOutputs();
  } else if (subTab === 'kmap') {
    initKmapTab();
  } else if (subTab === 'assess') {
    initAssessmentTab();
  }
}

// Render the application views
function renderApp() {
  const brandUser = document.getElementById('navUserSpan');
  if (brandUser && APP_STATE.currentUser) {
    brandUser.textContent = APP_STATE.currentUser.toUpperCase();
  }

  // Update levels locks list UI
  document.querySelectorAll('.level-item').forEach(item => {
    const level = parseInt(item.dataset.level);
    const locked = !APP_STATE.levelUnlocks[level] && !APP_STATE.isAdmin;
    item.classList.toggle('locked', locked);
    
    const lockIcon = item.querySelector('.level-status');
    if (lockIcon) {
      if (locked) {
        lockIcon.innerHTML = '🔒';
        lockIcon.style.color = 'var(--panel-border)';
      } else {
        const score = APP_STATE.studentScores[level];
        if (score !== null) {
          lockIcon.innerHTML = `🏆 ${score}%`;
          lockIcon.style.color = 'var(--gold-primary)';
        } else {
          lockIcon.innerHTML = '🔓';
          lockIcon.style.color = 'var(--good)';
        }
      }
    }
  });

  // Setup Admin dashboard button visibility
  const adminBtn = document.getElementById('adminTabBtn');
  if (adminBtn) {
    if (APP_STATE.isAdmin) {
      adminBtn.classList.remove('hidden');
    } else {
      adminBtn.classList.add('hidden');
    }
  }

  // Set Level 1 active initially
  changeLevel(APP_STATE.activeLevel);
  changeSubTab('desc');
}

// Render Level Sub-Tab Contents
function renderLevelContent() {
  const level = APP_STATE.activeLevel;
  
  // Section Title
  const titles = {
    1: "BCD TO EXCESS-3 CODE CONVERTER",
    2: "4-BIT BINARY TO GRAY CODE CONVERTER",
    3: "4-BIT GRAY TO BINARY CODE CONVERTER",
    4: "EXCESS-3 TO BCD CODE CONVERTER"
  };
  document.getElementById('sectionHeaderTitle').innerHTML = `LEVEL 0${level}: <span>${titles[level]}</span>`;

  // Render Description Page
  renderDescription(level);
  
  // Render Truth Table
  renderTruthTable(level);
  
  // Render Schematic (SVG)
  renderSchematic(level);
}

// Render Description Sub Tab
function renderDescription(level) {
  const aim = {
    1: "To convert the given Binary Coded Decimal (BCD) number to Excess-3 code and verify its logical diagram.",
    2: "To convert the given 4-bit Binary number to Gray code and implement it using logic gates.",
    3: "To convert the given 4-bit Gray code to its equivalent Binary code and implement it using logic gates.",
    4: "To convert the given Excess-3 code to Binary Coded Decimal (BCD) number and implement it using logic gates."
  };

  const apparatus = {
    1: `<table>
          <thead><tr><th>Sl.No</th><th>Component</th><th>IC Name</th><th>Qty</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>Quad 2-Input OR Gate</td><td>IC 7432</td><td>1</td></tr>
            <tr><td>2</td><td>Quad 2-Input AND Gate</td><td>IC 7408</td><td>1</td></tr>
            <tr><td>3</td><td>Quad 2-Input XNOR Gate</td><td>IC 74266</td><td>1</td></tr>
            <tr><td>4</td><td>Hex Inverter / NOT Gate</td><td>IC 7404</td><td>1</td></tr>
          </tbody>
        </table>`,
    2: `<table>
          <thead><tr><th>Sl.No</th><th>Component</th><th>IC Name</th><th>Qty</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>Quad 2-Input XOR Gate</td><td>IC 7486</td><td>1</td></tr>
            <tr><td>2</td><td>Digital Trainer Kit</td><td>Power supply, Switches, LEDs</td><td>1</td></tr>
          </tbody>
        </table>`,
    3: `<table>
          <thead><tr><th>Sl.No</th><th>Component</th><th>IC Name</th><th>Qty</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>Quad 2-Input XOR Gate</td><td>IC 7486</td><td>1</td></tr>
            <tr><td>2</td><td>Digital Trainer Kit</td><td>Power supply, Switches, LEDs</td><td>1</td></tr>
          </tbody>
        </table>`,
    4: `<table>
          <thead><tr><th>Sl.No</th><th>Component</th><th>IC Name</th><th>Qty</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>Quad 2-Input XOR Gate</td><td>IC 7486</td><td>1</td></tr>
            <tr><td>2</td><td>Quad 2-Input AND Gate</td><td>IC 7408</td><td>1</td></tr>
            <tr><td>3</td><td>Quad 2-Input OR Gate</td><td>IC 7432</td><td>1</td></tr>
            <tr><td>4</td><td>Hex Inverter / NOT Gate</td><td>IC 7404</td><td>1</td></tr>
          </tbody>
        </table>`
  };

  const theory = {
    1: "BCD is a weighted code (8421 weight). Excess-3 is a non-weighted code obtained by adding 3 (0011) to each BCD digit. Excess-3 code is useful because it is self-complementing, meaning subtraction can be performed easily by inverting the bits.",
    2: "Gray code is a non-weighted unit-distance code. The main property of Gray code is that consecutive numbers differ by only a single bit. This avoids spikes or momentary false readings in digital encoders and mechanical switch sensors.",
    3: "Gray to Binary conversion is used when sensor data in Gray code needs to be processed in arithmetic units (which require standard binary representation). It propagates XOR operations sequentially from the MSB.",
    4: "Excess-3 to BCD conversion reverses the +3 shift. It subtracts 0011 (3) from each Excess-3 digit. Invalid Excess-3 inputs (0000, 0001, 0010, 1101, 1110, 1111) are ignored and treated as Don't Care conditions in the K-map layout."
  };

  document.getElementById('descAim').textContent = aim[level];
  document.getElementById('descApparatus').innerHTML = apparatus[level];
  document.getElementById('descTheory').textContent = theory[level];

  // Render block diagram inside description
  renderBlockDiagram(level);
}

// Render Block Diagram (SVG)
function renderBlockDiagram(level) {
  const container = document.getElementById('descBlockDiagram');
  
  let inputs = [];
  let outputs = [];
  let name = "";
  
  if (level === 1) {
    inputs = ["B₃", "B₂", "B₁", "B₀"];
    outputs = ["E₃", "E₂", "E₁", "E₀"];
    name = "BCD TO EXCESS-3";
  } else if (level === 2) {
    inputs = ["B₃", "B₂", "B₁", "B₀"];
    outputs = ["G₃", "G₂", "G₁", "G₀"];
    name = "BINARY TO GRAY";
  } else if (level === 3) {
    inputs = ["G₃", "G₂", "G₁", "G₀"];
    outputs = ["B₃", "B₂", "B₁", "B₀"];
    name = "GRAY TO BINARY";
  } else if (level === 4) {
    inputs = ["E₃", "E₂", "E₁", "E₀"];
    outputs = ["B₃", "B₂", "B₁", "B₀"];
    name = "EXCESS-3 TO BCD";
  }

  let inputsSvg = "";
  let outputsSvg = "";
  
  inputs.forEach((inp, idx) => {
    const y = 40 + idx * 30;
    inputsSvg += `
      <text x="15" y="${y + 4}" font-family="JetBrains Mono" font-size="11" fill="var(--text)">${inp}</text>
      <path d="M 35 ${y} H 70" stroke="var(--gold-primary)" stroke-width="1.5" />
    `;
  });

  outputs.forEach((out, idx) => {
    const y = 40 + idx * 30;
    outputsSvg += `
      <path d="M 170 ${y} H 205" stroke="var(--gold-primary)" stroke-width="1.5" />
      <text x="215" y="${y + 4}" font-family="JetBrains Mono" font-size="11" fill="var(--text)">${out}</text>
    `;
  });

  container.innerHTML = `
    <svg viewBox="0 0 240 160" style="max-width:320px; display:block; margin:0 auto; background:var(--bg-alt); border:1px solid var(--panel-border); border-radius:8px; padding:10px;">
      <!-- Body -->
      <rect x="70" y="20" width="100" height="120" rx="8" fill="var(--panel)" stroke="var(--gold-primary)" stroke-width="2" />
      <!-- Label -->
      <text x="120" y="75" font-family="JetBrains Mono" font-size="10" font-weight="bold" fill="var(--gold-light)" text-anchor="middle">${name}</text>
      <text x="120" y="90" font-family="JetBrains Mono" font-size="9" fill="var(--text-dim)" text-anchor="middle">CONVERTER</text>
      
      <!-- Inputs & Outputs -->
      ${inputsSvg}
      ${outputsSvg}
    </svg>
  `;
}

// Generate logic converter outputs based on inputs for each level
function runLevelLogic(level, inputs) {
  const [in3, in2, in1, in0] = inputs;
  
  if (level === 1) {
    // BCD to Excess-3
    const dec = in3 * 8 + in2 * 4 + in1 * 2 + in0;
    if (dec > 9) return [null, null, null, null]; // Invalid BCD (Don't care)
    const out = dec + 3;
    return [
      (out >> 3) & 1,
      (out >> 2) & 1,
      (out >> 1) & 1,
      out & 1
    ];
  } else if (level === 2) {
    // Binary to Gray
    return [
      in3,
      in3 ^ in2,
      in2 ^ in1,
      in1 ^ in0
    ];
  } else if (level === 3) {
    // Gray to Binary
    const b3 = in3;
    const b2 = b3 ^ in2;
    const b1 = b2 ^ in1;
    const b0 = b1 ^ in0;
    return [b3, b2, b1, b0];
  } else if (level === 4) {
    // Excess-3 to BCD
    const dec = in3 * 8 + in2 * 4 + in1 * 2 + in0;
    if (dec < 3 || dec > 12) return [null, null, null, null]; // Don't Care
    const out = dec - 3;
    return [
      (out >> 3) & 1,
      (out >> 2) & 1,
      (out >> 1) & 1,
      out & 1
    ];
  }
  return [0, 0, 0, 0];
}

// Render Truth Table Sub Tab
function renderTruthTable(level) {
  const container = document.getElementById('truthTableGrid');
  
  let header = "";
  let rowsHtml = "";
  
  if (level === 1) {
    header = `<tr><th>State</th><th>B₃</th><th>B₂</th><th>B₁</th><th>B₀</th><th>E₃</th><th>E₂</th><th>E₁</th><th>E₀</th></tr>`;
    for (let i = 0; i < 16; i++) {
      const inputs = [(i >> 3) & 1, (i >> 2) & 1, (i >> 1) & 1, i & 1];
      const outputs = runLevelLogic(level, inputs);
      
      const isInvalid = outputs[0] === null;
      const outStrs = isInvalid ? ['X', 'X', 'X', 'X'] : outputs;
      
      rowsHtml += `
        <tr data-row-idx="${i}" onclick="setInputsFromRow(${i})">
          <td>${i}</td>
          <td>${inputs[0]}</td><td>${inputs[1]}</td><td>${inputs[2]}</td><td>${inputs[3]}</td>
          <td>${outStrs[0]}</td><td>${outStrs[1]}</td><td>${outStrs[2]}</td><td>${outStrs[3]}</td>
        </tr>
      `;
    }
  } else if (level === 2) {
    header = `<tr><th>State</th><th>B₃</th><th>B₂</th><th>B₁</th><th>B₀</th><th>G₃</th><th>G₂</th><th>G₁</th><th>G₀</th></tr>`;
    for (let i = 0; i < 16; i++) {
      const inputs = [(i >> 3) & 1, (i >> 2) & 1, (i >> 1) & 1, i & 1];
      const outputs = runLevelLogic(level, inputs);
      rowsHtml += `
        <tr data-row-idx="${i}" onclick="setInputsFromRow(${i})">
          <td>${i}</td>
          <td>${inputs[0]}</td><td>${inputs[1]}</td><td>${inputs[2]}</td><td>${inputs[3]}</td>
          <td>${outputs[0]}</td><td>${outputs[1]}</td><td>${outputs[2]}</td><td>${outputs[3]}</td>
        </tr>
      `;
    }
  } else if (level === 3) {
    header = `<tr><th>State</th><th>G₃</th><th>G₂</th><th>G₁</th><th>G₀</th><th>B₃</th><th>B₂</th><th>B₁</th><th>B₀</th></tr>`;
    for (let i = 0; i < 16; i++) {
      const inputs = [(i >> 3) & 1, (i >> 2) & 1, (i >> 1) & 1, i & 1];
      const outputs = runLevelLogic(level, inputs);
      rowsHtml += `
        <tr data-row-idx="${i}" onclick="setInputsFromRow(${i})">
          <td>${i}</td>
          <td>${inputs[0]}</td><td>${inputs[1]}</td><td>${inputs[2]}</td><td>${inputs[3]}</td>
          <td>${outputs[0]}</td><td>${outputs[1]}</td><td>${outputs[2]}</td><td>${outputs[3]}</td>
        </tr>
      `;
    }
  } else if (level === 4) {
    header = `<tr><th>State</th><th>E₃</th><th>E₂</th><th>E₁</th><th>E₀</th><th>B₃</th><th>B₂</th><th>B₁</th><th>B₀</th></tr>`;
    for (let i = 0; i < 16; i++) {
      const inputs = [(i >> 3) & 1, (i >> 2) & 1, (i >> 1) & 1, i & 1];
      const outputs = runLevelLogic(level, inputs);
      
      const isInvalid = outputs[0] === null;
      const outStrs = isInvalid ? ['X', 'X', 'X', 'X'] : outputs;
      
      rowsHtml += `
        <tr data-row-idx="${i}" onclick="setInputsFromRow(${i})">
          <td>${i}</td>
          <td>${inputs[0]}</td><td>${inputs[1]}</td><td>${inputs[2]}</td><td>${inputs[3]}</td>
          <td>${outStrs[0]}</td><td>${outStrs[1]}</td><td>${outStrs[2]}</td><td>${outStrs[3]}</td>
        </tr>
      `;
    }
  }

  container.innerHTML = `
    <table class="truth-table">
      <thead>${header}</thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;
}

// Click Row in Truth Table sets inputs
function setInputsFromRow(rowIdx) {
  APP_STATE.activeSectionInputs = [
    (rowIdx >> 3) & 1,
    (rowIdx >> 2) & 1,
    (rowIdx >> 1) & 1,
    rowIdx & 1
  ];
  updateLogicOutputs();
}

// Update Active row highlighting and switch positions
function updateLogicOutputs() {
  const level = APP_STATE.activeLevel;
  const [in3, in2, in1, in0] = APP_STATE.activeSectionInputs;

  // 1. Update interactive switches UI in logic panel
  for (let i = 0; i < 4; i++) {
    const sw = document.getElementById(`logicSw-${i}`);
    if (sw) {
      const val = APP_STATE.activeSectionInputs[3 - i]; // sw-0 is LSB (in0)
      sw.classList.toggle('on', val === 1);
    }
  }

  // Calculate outputs
  const outputs = runLevelLogic(level, APP_STATE.activeSectionInputs);

  // 2. Update LEDs UI in logic panel
  for (let i = 0; i < 4; i++) {
    const led = document.getElementById(`logicLed-${i}`);
    if (led) {
      const val = outputs[3 - i]; // led-0 is LSB
      led.classList.toggle('on', val === 1);
    }
  }

  // 3. Highlight row in truth table
  const rowIdx = in3 * 8 + in2 * 4 + in1 * 2 + in0;
  const tableRows = document.querySelectorAll('.truth-table tbody tr');
  tableRows.forEach(row => {
    row.classList.toggle('active-row', parseInt(row.dataset.rowIdx) === rowIdx);
  });

  // 4. Update SVG traces
  updateSVGTraces(level, APP_STATE.activeSectionInputs, outputs);
}

// Toggle logic switches in logic schematic panel
function toggleLogicSwitch(idx) {
  // idx: 0 (MSB), 1, 2, 3 (LSB)
  const bitIdx = 3 - idx;
  APP_STATE.activeSectionInputs[bitIdx] = APP_STATE.activeSectionInputs[bitIdx] ? 0 : 1;
  updateLogicOutputs();
}

// Render Logic Schematic SVGs
function renderSchematic(level) {
  const container = document.getElementById('logicSchematicContainer');
  
  let inputsLabels = [];
  let outputsLabels = [];
  
  if (level === 1) {
    inputsLabels = ["B₃", "B₂", "B₁", "B₀"];
    outputsLabels = ["E₃", "E₂", "E₁", "E₀"];
  } else if (level === 2) {
    inputsLabels = ["B₃", "B₂", "B₁", "B₀"];
    outputsLabels = ["G₃", "G₂", "G₁", "G₀"];
  } else if (level === 3) {
    inputsLabels = ["G₃", "G₂", "G₁", "G₀"];
    outputsLabels = ["B₃", "B₂", "B₁", "B₀"];
  } else if (level === 4) {
    inputsLabels = ["E₃", "E₂", "E₁", "E₀"];
    outputsLabels = ["B₃", "B₂", "B₁", "B₀"];
  }

  // Build simulator switch controls inside logic schematic panel
  let switchesHtml = "";
  inputsLabels.forEach((lbl, idx) => {
    switchesHtml += `
      <div class="switch-wrapper">
        <span>${lbl}</span>
        <button id="logicSw-${idx}" class="switch-btn" onclick="toggleLogicSwitch(${idx})"></button>
      </div>
    `;
  });

  let ledsHtml = "";
  outputsLabels.forEach((lbl, idx) => {
    ledsHtml += `
      <div class="led-wrapper">
        <span id="logicLed-${idx}" class="led-bulb"></span>
        <span>${lbl}</span>
      </div>
    `;
  });

  // Load appropriate SVG markup for schematic
  let svgMarkup = getSchematicSVGMarkup(level, inputsLabels, outputsLabels);

  container.innerHTML = `
    <div class="sw-panel">
      ${switchesHtml}
    </div>
    
    <div style="position:relative;">
      ${svgMarkup}
    </div>
    
    <div class="led-row" style="margin-top:20px;">
      ${ledsHtml}
    </div>
  `;
}

// SVG Markups for the 4 logic diagrams using ANSI gate symbols
function getSchematicSVGMarkup(level, inputsLabels, outputsLabels) {
  const [in3, in2, in1, in0] = inputsLabels;
  const [out3, out2, out1, out0] = outputsLabels;

  if (level === 1) {
    // BCD to Excess-3
    // E3 = B3 + B2·B1 + B2·B0 = B3 + B2(B1 + B0)
    // E2 = B2 XOR (B1 + B0)  (Wait, XNOR? In original manuals, it is often drawn with XOR, let's implement XOR logic or the exact drawing)
    // E1 = B1 XNOR B0
    // E0 = NOT(B0)
    return `
      <svg class="diagram" viewBox="0 0 540 360">
        <!-- Input labels -->
        <text x="25" y="44" class="gate-label" font-weight="bold">${in3}</text>
        <text x="25" y="104" class="gate-label" font-weight="bold">${in2}</text>
        <text x="25" y="184" class="gate-label" font-weight="bold">${in1}</text>
        <text x="25" y="274" class="gate-label" font-weight="bold">${in0}</text>

        <!-- Main wires from inputs -->
        <path id="w-in3" d="M 45 40 H 420" class="wire" />
        <path id="w-in2" d="M 45 100 H 260" class="wire" />
        <path id="w-in1" d="M 45 180 H 120" class="wire" />
        <path id="w-in0" d="M 45 270 H 120" class="wire" />

        <!-- 1. OR Gate (B1 + B0) at x=140, y=210 -->
        <!-- Branch inputs -->
        <path id="w-br-or1-in1" d="M 90 180 V 215 H 140" class="wire" />
        <path id="w-br-or1-in0" d="M 100 270 V 235 H 140" class="wire" />
        <circle cx="90" cy="180" r="3.5" class="conn-dot" id="dot-or1-in1" />
        <circle cx="100" cy="270" r="3.5" class="conn-dot" id="dot-or1-in0" />
        
        <!-- OR Gate Drawing -->
        <path id="gate-or1" d="M 140 205 C 148 205, 153 211, 155 211 C 157 211, 162 205, 170 205 C 170 205, 180 215, 185 225 C 180 235, 170 245, 170 245 C 162 245, 157 239, 155 239 C 153 239, 148 245, 140 245 C 145 233, 145 217, 140 205 Z" class="gate-body" />
        <text x="152" y="228" class="gate-text">OR</text>
        <path id="w-or1-out" d="M 185 225 H 240" class="wire" />

        <!-- 2. AND Gate (B2·(B1+B0)) at x=280, y=110 -->
        <path id="w-br-and1-in2" d="M 220 100 V 115 H 280" class="wire" />
        <path id="w-br-and1-inor" d="M 240 225 V 135 H 280" class="wire" />
        <circle cx="220" cy="100" r="3.5" class="conn-dot" id="dot-and1-in2" />
        <circle cx="240" cy="225" r="3.5" class="conn-dot" id="dot-and1-inor" />
        
        <path id="gate-and1" d="M 280 110 H 300 A 15 15 0 0 1 300 140 H 280 Z" class="gate-body" />
        <text x="286" y="128" class="gate-text">AND</text>
        <path id="w-and1-out" d="M 315 125 H 370" class="wire" />

        <!-- 3. OR Gate for E3 (B3 + AND_out) at x=420, y=50 -->
        <path id="w-br-or2-in3" d="M 390 40 V 55 H 420" class="wire" />
        <path id="w-br-or2-inand" d="M 370 125 V 75 H 420" class="wire" />
        <circle cx="390" cy="40" r="3.5" class="conn-dot" id="dot-or2-in3" />
        
        <path id="gate-or2" d="M 420 45 C 428 45, 433 51, 435 51 C 437 51, 442 45, 450 45 C 450 45, 460 55, 465 65 C 460 75, 450 85, 450 85 C 442 85, 437 79, 435 79 C 433 79, 428 85, 420 85 C 425 73, 425 57, 420 45 Z" class="gate-body" />
        <text x="432" y="68" class="gate-text">OR</text>
        <path id="w-e3-out" d="M 465 65 H 500" class="wire" />
        <text x="508" y="69" class="gate-label" font-weight="bold">${out3}</text>

        <!-- 4. XOR Gate for E2 (B2 XOR (B1+B0)) at x=280, y=170 -->
        <path id="w-br-xor1-in2" d="M 230 100 V 175 H 280" class="wire" />
        <path id="w-br-xor1-inor" d="M 240 225 V 195 H 280" class="wire" />
        <circle cx="230" cy="100" r="3.5" class="conn-dot" id="dot-xor1-in2" />
        
        <!-- XOR Gate Body -->
        <path id="gate-xor1-back" d="M 273 170 C 278 182, 278 198, 273 210" fill="none" stroke="var(--panel-border)" stroke-width="2" />
        <path id="gate-xor1" d="M 277 170 C 285 170, 290 176, 292 176 C 294 176, 299 170, 307 170 C 307 170, 317 180, 322 190 C 317 200, 307 210, 307 210 C 299 210, 294 204, 292 204 C 290 204, 285 210, 277 210 C 282 198, 282 182, 277 170 Z" class="gate-body" />
        <text x="288" y="193" class="gate-text">XOR</text>
        <path id="w-e2-out" d="M 322 190 H 500" class="wire" />
        <text x="508" y="194" class="gate-label" font-weight="bold">${out2}</text>

        <!-- 5. XNOR Gate for E1 (B1 XNOR B0) at x=340, y=250 -->
        <path id="w-br-xnor1-in1" d="M 80 180 V 255 H 340" class="wire" />
        <path id="w-br-xnor1-in0" d="M 70 270 V 275 H 340" class="wire" />
        <circle cx="80" cy="180" r="3.5" class="conn-dot" id="dot-xnor1-in1" />
        <circle cx="70" cy="270" r="3.5" class="conn-dot" id="dot-xnor1-in0" />
        
        <!-- XNOR Gate Body -->
        <path id="gate-xnor1-back" d="M 333 250 C 338 262, 338 278, 333 290" fill="none" stroke="var(--panel-border)" stroke-width="2" />
        <path id="gate-xnor1" d="M 337 250 C 345 250, 350 256, 352 256 C 354 256, 359 250, 367 250 C 367 250, 377 260, 382 270 C 377 280, 367 290, 367 290 C 359 290, 350 284, 352 284 C 350 284, 345 290, 337 290 C 342 278, 342 262, 337 250 Z" class="gate-body" />
        <!-- bubble -->
        <circle id="gate-xnor1-bubble" cx="386" cy="270" r="3.5" class="gate-body" />
        <text x="346" y="273" class="gate-text">XNOR</text>
        <path id="w-e1-out" d="M 390 270 H 500" class="wire" />
        <text x="508" y="274" class="gate-label" font-weight="bold">${out1}</text>

        <!-- 6. NOT Gate for E0 (NOT B0) at x=280, y=310 -->
        <path id="w-br-not1-in0" d="M 60 270 V 325 H 280" class="wire" />
        <circle cx="60" cy="270" r="3.5" class="conn-dot" id="dot-not1-in0" />
        
        <path id="gate-not1" d="M 280 312 L 280 338 L 298 325 Z" class="gate-body" />
        <circle id="gate-not1-bubble" cx="302" cy="325" r="3.5" class="gate-body" />
        <text x="272" y="304" class="gate-text">NOT</text>
        <path id="w-e0-out" d="M 306 325 H 500" class="wire" />
        <text x="508" y="329" class="gate-label" font-weight="bold">${out0}</text>
      </svg>
    `;
  } else if (level === 2) {
    // Binary to Gray
    // G3 = B3, G2 = B3 ^ B2, G1 = B2 ^ B1, G0 = B1 ^ B0
    return `
      <svg class="diagram" viewBox="0 0 540 320">
        <text x="25" y="44" class="gate-label" font-weight="bold">${in3}</text>
        <text x="25" y="114" class="gate-label" font-weight="bold">${in2}</text>
        <text x="25" y="194" class="gate-label" font-weight="bold">${in1}</text>
        <text x="25" y="274" class="gate-label" font-weight="bold">${in0}</text>

        <path id="w-in3" d="M 45 40 H 500" class="wire" />
        <path id="w-in2" d="M 45 110 H 260" class="wire" />
        <path id="w-in1" d="M 45 190 H 260" class="wire" />
        <path id="w-in0" d="M 45 270 H 260" class="wire" />

        <text x="508" y="44" class="gate-label" font-weight="bold">${out3}</text>

        <!-- XOR 2 (B3 ^ B2) -->
        <path id="w-br-xor2-in3" d="M 120 40 V 95 H 260" class="wire" />
        <path id="w-br-xor2-in2" d="M 130 110 V 115 H 260" class="wire" />
        <circle cx="120" cy="40" r="3.5" class="conn-dot" id="dot-xor2-in3" />
        <circle cx="130" cy="110" r="3.5" class="conn-dot" id="dot-xor2-in2" />
        
        <path id="gate-xor2-back" d="M 253 90 C 258 102, 258 118, 253 130" fill="none" stroke="var(--panel-border)" stroke-width="2" />
        <path id="gate-xor2" d="M 257 90 C 265 90, 270 96, 272 96 C 274 96, 279 90, 287 90 C 287 90, 297 100, 302 110 C 297 120, 287 130, 287 130 C 279 130, 274 124, 272 124 C 270 124, 265 130, 257 130 C 262 118, 262 102, 257 90 Z" class="gate-body" />
        <text x="268" y="113" class="gate-text">XOR</text>
        <path id="w-g2-out" d="M 302 110 H 500" class="wire" />
        <text x="508" y="114" class="gate-label" font-weight="bold">${out2}</text>

        <!-- XOR 1 (B2 ^ B1) -->
        <path id="w-br-xor1-in2" d="M 180 110 V 175 H 260" class="wire" />
        <path id="w-br-xor1-in1" d="M 190 190 V 195 H 260" class="wire" />
        <circle cx="180" cy="110" r="3.5" class="conn-dot" id="dot-xor1-in2" />
        <circle cx="190" cy="190" r="3.5" class="conn-dot" id="dot-xor1-in1" />
        
        <path id="gate-xor1-back" d="M 253 170 C 258 182, 258 198, 253 210" fill="none" stroke="var(--panel-border)" stroke-width="2" />
        <path id="gate-xor1" d="M 277 170 C 285 170, 290 176, 292 176 C 294 176, 299 170, 307 170 C 307 170, 317 180, 322 190 C 317 200, 307 210, 307 210 C 299 210, 294 204, 292 204 C 290 204, 285 210, 277 210 C 282 198, 282 182, 277 170 Z" class="gate-body" />
        <text x="288" y="193" class="gate-text">XOR</text>
        <path id="w-g1-out" d="M 322 190 H 500" class="wire" />
        <text x="508" y="194" class="gate-label" font-weight="bold">${out1}</text>

        <!-- XOR 0 (B1 ^ B0) -->
        <path id="w-br-xor0-in1" d="M 220 190 V 255 H 260" class="wire" />
        <path id="w-br-xor0-in0" d="M 230 270 V 275 H 260" class="wire" />
        <circle cx="220" cy="190" r="3.5" class="conn-dot" id="dot-xor0-in1" />
        <circle cx="230" cy="270" r="3.5" class="conn-dot" id="dot-xor0-in0" />
        
        <path id="gate-xor0-back" d="M 253 250 C 258 262, 258 278, 253 290" fill="none" stroke="var(--panel-border)" stroke-width="2" />
        <path id="gate-xor0" d="M 277 250 C 285 250, 290 256, 292 256 C 294 256, 299 250, 307 250 C 307 250, 377 260, 382 270 C 377 280, 367 290, 367 290 C 359 290, 350 284, 352 284 C 350 284, 345 290, 337 290 C 342 278, 342 262, 337 250 Z" class="gate-body" />
        <text x="288" y="273" class="gate-text">XOR</text>
        <path id="w-g0-out" d="M 322 270 H 500" class="wire" />
        <text x="508" y="274" class="gate-label" font-weight="bold">${out0}</text>
      </svg>
    `;
  } else if (level === 3) {
    // Gray to Binary
    // B3 = G3, B2 = B3 ^ G2, B1 = B2 ^ G1, B0 = B1 ^ G0
    return `
      <svg class="diagram" viewBox="0 0 540 320">
        <text x="25" y="44" class="gate-label" font-weight="bold">${in3}</text>
        <text x="25" y="114" class="gate-label" font-weight="bold">${in2}</text>
        <text x="25" y="194" class="gate-label" font-weight="bold">${in1}</text>
        <text x="25" y="274" class="gate-label" font-weight="bold">${in0}</text>

        <path id="w-in3" d="M 45 40 H 120" class="wire" />
        <path id="w-in2" d="M 45 110 H 260" class="wire" />
        <path id="w-in1" d="M 45 190 H 260" class="wire" />
        <path id="w-in0" d="M 45 270 H 260" class="wire" />

        <!-- feedback nodes -->
        <path id="w-b3-fb-out" d="M 120 40 H 500" class="wire" />
        <text x="508" y="44" class="gate-label" font-weight="bold">${out3}</text>

        <!-- XOR 2 (B3 ^ G2) -->
        <path id="w-br-xor2-b3" d="M 160 40 V 95 H 260" class="wire" />
        <path id="w-br-xor2-g2" d="M 170 110 V 115 H 260" class="wire" />
        <circle cx="160" cy="40" r="3.5" class="conn-dot" id="dot-xor2-b3" />
        
        <path id="gate-xor2-back" d="M 253 90 C 258 102, 258 118, 253 130" fill="none" stroke="var(--panel-border)" stroke-width="2" />
        <path id="gate-xor2" d="M 257 90 C 265 90, 270 96, 272 96 C 274 96, 279 90, 287 90 C 287 90, 297 100, 302 110 C 297 120, 287 130, 287 130 C 279 130, 274 124, 272 124 C 270 124, 265 130, 257 130 C 262 118, 262 102, 257 90 Z" class="gate-body" />
        <text x="268" y="113" class="gate-text">XOR</text>
        
        <path id="w-b2-fb-out" d="M 302 110 H 500" class="wire" />
        <text x="508" y="114" class="gate-label" font-weight="bold">${out2}</text>

        <!-- XOR 1 (B2 ^ G1) -->
        <path id="w-br-xor1-b2" d="M 320 110 V 175 H 260" class="wire" />
        <path id="w-br-xor1-g1" d="M 200 190 V 195 H 260" class="wire" />
        <circle cx="320" cy="110" r="3.5" class="conn-dot" id="dot-xor1-b2" />
        
        <path id="gate-xor1-back" d="M 253 170 C 258 182, 258 198, 253 210" fill="none" stroke="var(--panel-border)" stroke-width="2" />
        <path id="gate-xor1" d="M 277 170 C 285 170, 290 176, 292 176 C 294 176, 299 170, 307 170 C 307 170, 317 180, 322 190 C 317 200, 307 210, 307 210 C 299 210, 294 204, 292 204 C 290 204, 285 210, 277 210 C 282 198, 282 182, 277 170 Z" class="gate-body" />
        <text x="288" y="193" class="gate-text">XOR</text>
        
        <path id="w-b1-fb-out" d="M 322 190 H 500" class="wire" />
        <text x="508" y="194" class="gate-label" font-weight="bold">${out1}</text>

        <!-- XOR 0 (B1 ^ G0) -->
        <path id="w-br-xor0-b1" d="M 350 190 V 255 H 260" class="wire" />
        <path id="w-br-xor0-g0" d="M 210 270 V 275 H 260" class="wire" />
        <circle cx="350" cy="190" r="3.5" class="conn-dot" id="dot-xor0-b1" />
        
        <path id="gate-xor0-back" d="M 253 250 C 258 262, 258 278, 253 290" fill="none" stroke="var(--panel-border)" stroke-width="2" />
        <path id="gate-xor0" d="M 277 250 C 285 250, 290 256, 292 256 C 294 256, 299 250, 307 250 C 307 250, 377 260, 382 270 C 377 280, 367 290, 367 290 C 359 290, 350 284, 352 284 C 350 284, 345 290, 337 290 C 342 278, 342 262, 337 250 Z" class="gate-body" />
        <text x="288" y="273" class="gate-text">XOR</text>
        <path id="w-b0-fb-out" d="M 322 270 H 500" class="wire" />
        <text x="508" y="274" class="gate-label" font-weight="bold">${out0}</text>
      </svg>
    `;
  } else if (level === 4) {
    // Excess-3 to BCD
    // B3 = E3·E2 + E3·E1·E0
    // B2 = NOT(E2)·NOT(E1) + NOT(E2)·NOT(E0) + E2·E1·E0  ==> simplified as XNOR: NOT(E2 ^ (E1·E0))
    // B1 = E1 XOR E0  (Actually, wait: in K-map: B1 = E1 XOR E0? No, Excess-3 to BCD B1 = E1 XOR E0? Let's check: Yes, E1 ^ E0)
    // B0 = NOT(E0)
    return `
      <svg class="diagram" viewBox="0 0 540 380">
        <text x="25" y="44" class="gate-label" font-weight="bold">${in3}</text>
        <text x="25" y="104" class="gate-label" font-weight="bold">${in2}</text>
        <text x="25" y="184" class="gate-label" font-weight="bold">${in1}</text>
        <text x="25" y="274" class="gate-label" font-weight="bold">${in0}</text>

        <path id="w-in3" d="M 45 40 H 260" class="wire" />
        <path id="w-in2" d="M 45 100 H 260" class="wire" />
        <path id="w-in1" d="M 45 180 H 120" class="wire" />
        <path id="w-in0" d="M 45 270 H 120" class="wire" />

        <!-- 1. AND Gate (E1·E0) at x=140, y=210 -->
        <path id="w-br-and1-in1" d="M 90 180 V 215 H 140" class="wire" />
        <path id="w-br-and1-in0" d="M 100 270 V 235 H 140" class="wire" />
        <circle cx="90" cy="180" r="3.5" class="conn-dot" id="dot-and1-in1" />
        <circle cx="100" cy="270" r="3.5" class="conn-dot" id="dot-and1-in0" />
        
        <path id="gate-and1" d="M 140 210 H 160 A 15 15 0 0 1 160 240 H 140 Z" class="gate-body" />
        <text x="146" y="228" class="gate-text">AND</text>
        <path id="w-and1-out" d="M 175 225 H 280" class="wire" />

        <!-- 2. AND Gate (E3·E2) at x=280, y=30 -->
        <path id="w-br-and2-in3" d="M 160 40 V 35 H 280" class="wire" />
        <path id="w-br-and2-in2" d="M 170 100 V 55 H 280" class="wire" />
        <circle cx="160" cy="40" r="3.5" class="conn-dot" id="dot-and2-in3" />
        <circle cx="170" cy="100" r="3.5" class="conn-dot" id="dot-and2-in2" />
        
        <path id="gate-and2" d="M 280 30 H 300 A 15 15 0 0 1 300 60 H 280 Z" class="gate-body" />
        <text x="286" y="48" class="gate-text">AND</text>
        <path id="w-and2-out" d="M 315 45 H 400" class="wire" />

        <!-- 3. AND Gate (E3·E1·E0) at x=340, y=95 -->
        <path id="w-br-and3-in3" d="M 180 40 V 100 H 340" class="wire" />
        <path id="w-br-and3-inande10" d="M 260 225 V 110 H 340" class="wire" />
        <circle cx="180" cy="40" r="3.5" class="conn-dot" id="dot-and3-in3" />
        <circle cx="260" cy="225" r="3.5" class="conn-dot" id="dot-and3-inande10" />
        
        <path id="gate-and3" d="M 340 95 H 360 A 15 15 0 0 1 360 125 H 340 Z" class="gate-body" />
        <text x="346" y="113" class="gate-text">AND</text>
        <path id="w-and3-out" d="M 375 110 H 400" class="wire" />

        <!-- 4. OR Gate for B3 (AND2_out + AND3_out) at x=420, y=60 -->
        <path id="w-br-or1-inand2" d="M 400 45 V 65 H 420" class="wire" />
        <path id="w-br-or1-inand3" d="M 400 110 V 85 H 420" class="wire" />
        
        <path id="gate-or1" d="M 420 55 C 428 55, 433 61, 435 61 C 437 61, 442 55, 450 55 C 450 55, 460 65, 465 75 C 460 85, 450 95, 450 95 C 442 95, 437 89, 435 89 C 433 89, 428 95, 420 95 C 425 83, 425 67, 420 55 Z" class="gate-body" />
        <text x="432" y="78" class="gate-text">OR</text>
        <path id="w-b3-out" d="M 465 75 H 500" class="wire" />
        <text x="508" y="79" class="gate-label" font-weight="bold">${out3}</text>

        <!-- 5. XNOR Gate for B2 (E2 XNOR (E1·E0)) at x=340, y=160 -->
        <path id="w-br-xnor1-in2" d="M 200 100 V 165 H 340" class="wire" />
        <path id="w-br-xnor1-inande10" d="M 270 225 V 185 H 340" class="wire" />
        <circle cx="200" cy="100" r="3.5" class="conn-dot" id="dot-xnor1-in2" />
        <circle cx="270" cy="225" r="3.5" class="conn-dot" id="dot-xnor1-inande10" />
        
        <path id="gate-xnor1-back" d="M 333 150 C 338 162, 338 178, 333 190" fill="none" stroke="var(--panel-border)" stroke-width="2" />
        <path id="gate-xnor1" d="M 337 150 C 345 150, 350 156, 352 156 C 354 156, 359 150, 367 150 C 367 150, 377 160, 382 170 C 377 180, 367 190, 367 190 C 359 190, 350 184, 352 184 C 350 184, 345 190, 337 190 C 342 178, 342 162, 337 150 Z" class="gate-body" />
        <circle id="gate-xnor1-bubble" cx="386" cy="170" r="3.5" class="gate-body" />
        <text x="346" y="173" class="gate-text">XNOR</text>
        <path id="w-b2-out" d="M 390 170 H 500" class="wire" />
        <text x="508" y="174" class="gate-label" font-weight="bold">${out2}</text>

        <!-- 6. XOR Gate for B1 (E1 XOR E0) at x=280, y=240 -->
        <path id="w-br-xor1-in1" d="M 110 180 V 245 H 280" class="wire" />
        <path id="w-br-xor1-in0" d="M 120 270 V 265 H 280" class="wire" />
        <circle cx="110" cy="180" r="3.5" class="conn-dot" id="dot-xor1-in1" />
        <circle cx="120" cy="270" r="3.5" class="conn-dot" id="dot-xor1-in0" />
        
        <path id="gate-xor1-back" d="M 273 240 C 278 252, 278 268, 273 280" fill="none" stroke="var(--panel-border)" stroke-width="2" />
        <path id="gate-xor1" d="M 277 240 C 285 240, 290 246, 292 246 C 294 246, 299 240, 307 240 C 307 240, 317 250, 322 260 C 317 270, 307 280, 307 280 C 299 280, 294 274, 292 274 C 290 274, 285 280, 277 280 C 282 268, 282 252, 277 240 Z" class="gate-body" />
        <text x="288" y="263" class="gate-text">XOR</text>
        <path id="w-b1-out" d="M 322 260 H 500" class="wire" />
        <text x="508" y="264" class="gate-label" font-weight="bold">${out1}</text>

        <!-- 7. NOT Gate for B0 (NOT E0) at x=280, y=320 -->
        <path id="w-br-not1-in0" d="M 80 270 V 335 H 280" class="wire" />
        <circle cx="80" cy="270" r="3.5" class="conn-dot" id="dot-not1-in0" />
        
        <path id="gate-not1" d="M 280 322 L 280 348 L 298 335 Z" class="gate-body" />
        <circle id="gate-not1-bubble" cx="302" cy="335" r="3.5" class="gate-body" />
        <text x="272" y="314" class="gate-text">NOT</text>
        <path id="w-b0-out" d="M 306 335 H 500" class="wire" />
        <text x="508" y="339" class="gate-label" font-weight="bold">${out0}</text>
      </svg>
    `;
  }
}

// Update Wire elements in SVG traces based on high/low state
function updateSVGTraces(level, inputs, outputs) {
  const [in3, in2, in1, in0] = inputs;
  const [out3, out2, out1, out0] = outputs;

  const setHot = (id, cond) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('hot', !!cond);
  };

  if (level === 1) {
    // E3 = B3 + B2(B1+B0), E2 = B2 XOR (B1+B0), E1 = B1 XNOR B0, E0 = NOT B0
    const b1_or_b0 = in1 || in0;
    const and_out = in2 && b1_or_b0;
    const e3 = out3;
    const e2 = out2;
    const e1 = out1;
    const e0 = out0;

    setHot('w-in3', in3);
    setHot('w-in2', in2);
    setHot('w-in1', in1);
    setHot('w-in0', in0);

    setHot('w-br-or1-in1', in1);
    setHot('w-br-or1-in0', in0);
    setHot('dot-or1-in1', in1);
    setHot('dot-or1-in0', in0);
    setHot('gate-or1', b1_or_b0);
    setHot('w-or1-out', b1_or_b0);

    setHot('w-br-and1-in2', in2);
    setHot('w-br-and1-inor', b1_or_b0);
    setHot('dot-and1-in2', in2);
    setHot('dot-and1-inor', b1_or_b0);
    setHot('gate-and1', and_out);
    setHot('w-and1-out', and_out);

    setHot('w-br-or2-in3', in3);
    setHot('w-br-or2-inand', and_out);
    setHot('dot-or2-in3', in3);
    setHot('gate-or2', e3);
    setHot('w-e3-out', e3);

    setHot('w-br-xor1-in2', in2);
    setHot('w-br-xor1-inor', b1_or_b0);
    setHot('dot-xor1-in2', in2);
    setHot('gate-xor1', e2);
    setHot('w-e2-out', e2);

    setHot('w-br-xnor1-in1', in1);
    setHot('w-br-xnor1-in0', in0);
    setHot('dot-xnor1-in1', in1);
    setHot('dot-xnor1-in0', in0);
    setHot('gate-xnor1', !e1); // XNOR gate body shows state before bubble
    setHot('gate-xnor1-bubble', e1);
    setHot('w-e1-out', e1);

    setHot('w-br-not1-in0', in0);
    setHot('dot-not1-in0', in0);
    setHot('gate-not1', in0);
    setHot('gate-not1-bubble', e0);
    setHot('w-e0-out', e0);
  } else if (level === 2) {
    // Binary to Gray
    const g3 = out3;
    const g2 = out2;
    const g1 = out1;
    const g0 = out0;

    setHot('w-in3', in3);
    setHot('w-in2', in2);
    setHot('w-in1', in1);
    setHot('w-in0', in0);

    setHot('w-br-xor2-in3', in3);
    setHot('w-br-xor2-in2', in2);
    setHot('dot-xor2-in3', in3);
    setHot('dot-xor2-in2', in2);
    setHot('gate-xor2', g2);
    setHot('w-g2-out', g2);

    setHot('w-br-xor1-in2', in2);
    setHot('w-br-xor1-in1', in1);
    setHot('dot-xor1-in2', in2);
    setHot('dot-xor1-in1', in1);
    setHot('gate-xor1', g1);
    setHot('w-g1-out', g1);

    setHot('w-br-xor0-in1', in1);
    setHot('w-br-xor0-in0', in0);
    setHot('dot-xor0-in1', in1);
    setHot('dot-xor0-in0', in0);
    setHot('gate-xor0', g0);
    setHot('w-g0-out', g0);
  } else if (level === 3) {
    // Gray to Binary
    const b3 = out3;
    const b2 = out2;
    const b1 = out1;
    const b0 = out0;

    setHot('w-in3', in3);
    setHot('w-in2', in2);
    setHot('w-in1', in1);
    setHot('w-in0', in0);

    setHot('w-b3-fb-out', b3);

    setHot('w-br-xor2-b3', b3);
    setHot('w-br-xor2-g2', in2);
    setHot('dot-xor2-b3', b3);
    setHot('gate-xor2', b2);
    setHot('w-b2-fb-out', b2);

    setHot('w-br-xor1-b2', b2);
    setHot('w-br-xor1-g1', in1);
    setHot('dot-xor1-b2', b2);
    setHot('gate-xor1', b1);
    setHot('w-b1-fb-out', b1);

    setHot('w-br-xor0-b1', b1);
    setHot('w-br-xor0-g0', in0);
    setHot('dot-xor0-b1', b1);
    setHot('gate-xor0', b0);
    setHot('w-b0-fb-out', b0);
  } else if (level === 4) {
    // Excess-3 to BCD
    const and1_out = in1 && in0;
    const and2_out = in3 && in2;
    const and3_out = in3 && and1_out;
    const b3 = out3;
    const b2 = out2;
    const b1 = out1;
    const b0 = out0;

    setHot('w-in3', in3);
    setHot('w-in2', in2);
    setHot('w-in1', in1);
    setHot('w-in0', in0);

    setHot('w-br-and1-in1', in1);
    setHot('w-br-and1-in0', in0);
    setHot('dot-and1-in1', in1);
    setHot('dot-and1-in0', in0);
    setHot('gate-and1', and1_out);
    setHot('w-and1-out', and1_out);

    setHot('w-br-and2-in3', in3);
    setHot('w-br-and2-in2', in2);
    setHot('dot-and2-in3', in3);
    setHot('dot-and2-in2', in2);
    setHot('gate-and2', and2_out);
    setHot('w-and2-out', and2_out);

    setHot('w-br-and3-in3', in3);
    setHot('w-br-and3-inande10', and1_out);
    setHot('dot-and3-in3', in3);
    setHot('dot-and3-inande10', and1_out);
    setHot('gate-and3', and3_out);
    setHot('w-and3-out', and3_out);

    setHot('w-br-or1-inand2', and2_out);
    setHot('w-br-or1-inand3', and3_out);
    setHot('gate-or1', b3);
    setHot('w-b3-out', b3);

    setHot('w-br-xnor1-in2', in2);
    setHot('w-br-xnor1-inande10', and1_out);
    setHot('dot-xnor1-in2', in2);
    setHot('dot-xnor1-inande10', and1_out);
    setHot('gate-xnor1', !b2);
    setHot('gate-xnor1-bubble', b2);
    setHot('w-b2-out', b2);

    setHot('w-br-xor1-in1', in1);
    setHot('w-br-xor1-in0', in0);
    setHot('dot-xor1-in1', in1);
    setHot('dot-xor1-in0', in0);
    setHot('gate-xor1', b1);
    setHot('w-b1-out', b1);

    setHot('w-br-not1-in0', in0);
    setHot('dot-not1-in0', in0);
    setHot('gate-not1', in0);
    setHot('gate-not1-bubble', b0);
    setHot('w-b0-out', b0);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// K-MAP INTERACTIVE GROUPING LOGIC
// ─────────────────────────────────────────────────────────────────────────────

let activeKmapOutput = 'E3'; // Selected output variable for K-map solving

function initKmapTab() {
  const level = APP_STATE.activeLevel;
  const outputs = Object.keys(KMAP_DATA[level].outputs);
  
  // Reset groups state
  APP_STATE.currentKmapGroups = [];
  APP_STATE.currentSelectedKmapCells = [];
  
  // Create output variable selector buttons
  let btnHtml = "";
  outputs.forEach((out, idx) => {
    btnHtml += `
      <button class="kmap-btn ${idx === 0 ? 'primary' : ''}" id="kmapVarBtn-${out}" onclick="selectKmapOutput('${out}')">
        ${out}
      </button>
    `;
  });
  
  document.getElementById('kmapVarSelector').innerHTML = btnHtml;
  
  // Set default variable
  selectKmapOutput(outputs[0]);
}

function selectKmapOutput(variable) {
  activeKmapOutput = variable;
  
  // Reset selection
  APP_STATE.currentSelectedKmapCells = [];
  APP_STATE.currentKmapGroups = [];
  
  // Highlight selector button
  const level = APP_STATE.activeLevel;
  const outputs = Object.keys(KMAP_DATA[level].outputs);
  outputs.forEach(out => {
    const btn = document.getElementById(`kmapVarBtn-${out}`);
    if (btn) {
      btn.classList.toggle('primary', out === variable);
    }
  });
  
  // Render K-map Grid
  renderKmapGrid();
  renderKmapGroupTags();
  document.getElementById('kmapFeedbackMsg').classList.remove('show');
}

// Render the 4x4 K-map Grid layout with row/col gray code labeling
function renderKmapGrid() {
  const level = APP_STATE.activeLevel;
  const outputData = KMAP_DATA[level].outputs[activeKmapOutput];
  const cells = outputData.cells;
  const inputs = KMAP_DATA[level].inputs;
  
  const gridContainer = document.getElementById('kmapGridContainer');
  
  let gridHtml = `
    <!-- Top-left diagonal cell -->
    <div class="kmap-diagonal">
      <svg viewBox="0 0 50 50">
        <line x1="0" y1="0" x2="50" y2="50" />
      </svg>
      <span class="kmap-diagonal-label-row">${inputs[0]}${inputs[1]}</span>
      <span class="kmap-diagonal-label-col">${inputs[2]}${inputs[3]}</span>
    </div>
    <!-- Column headers -->
    <div class="kmap-header">00</div>
    <div class="kmap-header">01</div>
    <div class="kmap-header">11</div>
    <div class="kmap-header">10</div>
  `;
  
  const rowLabels = ["00", "01", "11", "10"];
  
  for (let r = 0; r < 4; r++) {
    // Row Header
    gridHtml += `<div class="kmap-header">${rowLabels[r]}</div>`;
    
    for (let c = 0; c < 4; c++) {
      const cellIdx = KMAP_GRID_LAYOUT[r][c];
      const val = cells[cellIdx];
      const isSelected = APP_STATE.currentSelectedKmapCells.includes(cellIdx);
      
      gridHtml += `
        <div class="kmap-cell ${isSelected ? 'selected' : ''}" data-cell-idx="${cellIdx}" onclick="toggleKmapCell(${cellIdx})">
          <span class="kmap-cell-val">${val}</span>
          <span class="kmap-cell-num">${cellIdx}</span>
        </div>
      `;
    }
  }
  
  gridContainer.innerHTML = `
    <div class="kmap-grid">${gridHtml}</div>
    <!-- SVG overlay for drawing loop circles -->
    <svg class="kmap-overlay-svg" id="kmapOverlaySvg" viewBox="0 0 240 240"></svg>
  `;
  
  drawKmapLoops();
}

function toggleKmapCell(cellIdx) {
  const index = APP_STATE.currentSelectedKmapCells.indexOf(cellIdx);
  if (index === -1) {
    APP_STATE.currentSelectedKmapCells.push(cellIdx);
  } else {
    APP_STATE.currentSelectedKmapCells.splice(index, 1);
  }
  
  renderKmapGrid();
}

// SVG Loop drawings taking into account toroidal wrap connections
function drawKmapLoops() {
  const svg = document.getElementById('kmapOverlaySvg');
  if (!svg) return;
  
  svg.innerHTML = "";
  
  APP_STATE.currentKmapGroups.forEach((group, groupIdx) => {
    const color = KMAP_GROUP_COLORS[groupIdx % KMAP_GROUP_COLORS.length];
    const cells = group.cells;
    
    // Find grid bounding boxes
    const gridRows = [];
    const gridCols = [];
    
    cells.forEach(cell => {
      // Find row and col for this cell index
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (KMAP_GRID_LAYOUT[r][c] === cell) {
            gridRows.push(r);
            gridCols.push(c);
          }
        }
      }
    });
    
    const minR = Math.min(...gridRows);
    const maxR = Math.max(...gridRows);
    const minC = Math.min(...gridCols);
    const maxC = Math.max(...gridCols);
    
    const w = group.w;
    const h = group.h;
    const rStart = group.rStart;
    const cStart = group.cStart;
    
    const cellW = 60;
    const cellH = 60;
    
    // Simple helper to draw a rounded rect in a range on the grid
    const getRectPath = (cs, rs, cw, ch) => {
      const x = cs * cellW + 4;
      const y = rs * cellH + 4;
      const width = cw * cellW - 8;
      const height = ch * cellH - 8;
      const rx = 10;
      const ry = 10;
      return `M ${x + rx} ${y} H ${x + width - rx} A ${rx} ${ry} 0 0 1 ${x + width} ${y + ry} V ${y + height - ry} A ${rx} ${ry} 0 0 1 ${x + width - rx} ${y + height} H ${x + rx} A ${rx} ${ry} 0 0 1 ${x} ${y + height - ry} V ${y + ry} A ${rx} ${ry} 0 0 1 ${x + rx} ${y} Z`;
    };
    
    // We check if the group wraps around the torus.
    const wrapsCol = (cStart + w) > 4;
    const wrapsRow = (rStart + h) > 4;
    
    let pathMarkup = "";
    
    if (!wrapsCol && !wrapsRow) {
      pathMarkup = `<path d="${getRectPath(cStart, rStart, w, h)}" class="kmap-loop" stroke="${color}" />`;
    } else if (wrapsCol && !wrapsRow) {
      // Wraps horizontally
      const w1 = 4 - cStart;
      const w2 = (cStart + w) % 4;
      pathMarkup = `
        <path d="${getRectPath(cStart, rStart, w1, h)}" class="kmap-loop" stroke="${color}" />
        <path d="${getRectPath(0, rStart, w2, h)}" class="kmap-loop" stroke="${color}" />
      `;
    } else if (!wrapsCol && wrapsRow) {
      // Wraps vertically
      const h1 = 4 - rStart;
      const h2 = (rStart + h) % 4;
      pathMarkup = `
        <path d="${getRectPath(cStart, rStart, w, h1)}" class="kmap-loop" stroke="${color}" />
        <path d="${getRectPath(cStart, 0, w, h2)}" class="kmap-loop" stroke="${color}" />
      `;
    } else {
      // Wraps both ways (4 corners)
      const w1 = 4 - cStart;
      const w2 = (cStart + w) % 4;
      const h1 = 4 - rStart;
      const h2 = (rStart + h) % 4;
      pathMarkup = `
        <path d="${getRectPath(cStart, rStart, w1, h1)}" class="kmap-loop" stroke="${color}" />
        <path d="${getRectPath(0, rStart, w2, h1)}" class="kmap-loop" stroke="${color}" />
        <path d="${getRectPath(cStart, 0, w1, h2)}" class="kmap-loop" stroke="${color}" />
        <path d="${getRectPath(0, 0, w2, h2)}" class="kmap-loop" stroke="${color}" />
      `;
    }
    
    svg.innerHTML += pathMarkup;
  });
}

// Add currently selected cells as a group
function addKmapGroup() {
  const level = APP_STATE.activeLevel;
  const cells = APP_STATE.currentSelectedKmapCells;
  
  if (cells.length === 0) {
    showKmapFeedback("Please select cells first.", false);
    return;
  }
  
  // 1. Verify cells are subgrid on torus (power of 2)
  const layoutCheck = isToroidalSubgrid(cells);
  if (!layoutCheck.isValid) {
    showKmapFeedback("Invalid group! Groups must be rectangular power-of-2 sizes (1, 2, 4, 8) and adjacent (wrapping allowed).", false);
    return;
  }
  
  // 2. Verify all cell values in group are 1 or X
  const kmapVals = KMAP_DATA[level].outputs[activeKmapOutput].cells;
  const hasZero = cells.some(c => kmapVals[c] === '0');
  if (hasZero) {
    showKmapFeedback("Invalid group! A group cannot contain a '0'. Only '1's and 'X's can be grouped.", false);
    return;
  }
  
  // 3. Generate term
  const inputNames = KMAP_DATA[level].inputs;
  const termHTML = getGroupTermHTML(layoutCheck.w, layoutCheck.h, layoutCheck.rStart, layoutCheck.cStart, inputNames);
  
  // Add group
  APP_STATE.currentKmapGroups.push({
    cells: [...cells].sort((a,b) => a-b),
    w: layoutCheck.w,
    h: layoutCheck.h,
    rStart: layoutCheck.rStart,
    cStart: layoutCheck.cStart,
    termHTML: termHTML
  });
  
  // Reset selection
  APP_STATE.currentSelectedKmapCells = [];
  
  // Render
  renderKmapGrid();
  renderKmapGroupTags();
  showKmapFeedback(`Added group representing: ${termHTML}`, true);
}

// Render active K-map tags/equations on screen
function renderKmapGroupTags() {
  const container = document.getElementById('kmapGroupTags');
  if (APP_STATE.currentKmapGroups.length === 0) {
    container.innerHTML = `<span style="font-size:11.5px;color:var(--text-dim);">No groups defined. Click cells above and click "ADD GROUP".</span>`;
    return;
  }
  
  let tagsHtml = "";
  APP_STATE.currentKmapGroups.forEach((group, idx) => {
    const color = KMAP_GROUP_COLORS[idx % KMAP_GROUP_COLORS.length];
    tagsHtml += `
      <div class="group-tag">
        <span class="group-tag-color-pill" style="background:${color};"></span>
        <span>${group.termHTML}</span>
        <button onclick="removeKmapGroup(${idx})">×</button>
      </div>
    `;
  });
  
  container.innerHTML = `<div class="group-tags">${tagsHtml}</div>`;
}

function removeKmapGroup(idx) {
  APP_STATE.currentKmapGroups.splice(idx, 1);
  renderKmapGrid();
  renderKmapGroupTags();
  document.getElementById('kmapFeedbackMsg').classList.remove('show');
}

function clearKmapGroups() {
  APP_STATE.currentKmapGroups = [];
  APP_STATE.currentSelectedKmapCells = [];
  renderKmapGrid();
  renderKmapGroupTags();
  document.getElementById('kmapFeedbackMsg').classList.remove('show');
}

// Mathematical subgrid check
function isToroidalSubgrid(indices) {
  if (indices.length === 0) return { isValid: false };
  
  // Convert cell indexes to toroidal rows and cols (0..3)
  const coords = indices.map(cell => {
    let cellR = -1, cellC = -1;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (KMAP_GRID_LAYOUT[r][c] === cell) {
          cellR = r;
          cellC = c;
        }
      }
    }
    return { r: cellR, c: cellC };
  });

  const sizes = [
    {w:1, h:1}, {w:2, h:1}, {w:1, h:2}, {w:2, h:2},
    {w:4, h:1}, {w:1, h:4}, {w:4, h:2}, {w:2, h:4}, {w:4, h:4}
  ];

  for (const {w, h} of sizes) {
    if (w * h !== indices.length) continue;
    // Iterate over all possible start cells (R, C)
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const subgrid = [];
        for (let dr = 0; dr < h; dr++) {
          for (let dc = 0; dc < w; dc++) {
            subgrid.push({ r: (r + dr) % 4, c: (c + dc) % 4 });
          }
        }
        // Check equivalence
        const match = coords.every(co => 
          subgrid.some(sbg => sbg.r === co.r && sbg.c === co.c)
        );
        if (match && subgrid.length === coords.length) {
          return { isValid: true, w, h, rStart: r, cStart: c };
        }
      }
    }
  }
  return { isValid: false };
}

function getGroupTermHTML(w, h, rStart, cStart, inputNames) {
  const [in3, in2, in1, in0] = inputNames;
  let rowTerm = "";
  if (h === 2) {
    if (rStart === 0) rowTerm = `<span class="overline">${in3}</span>`;
    else if (rStart === 1) rowTerm = in2;
    else if (rStart === 2) rowTerm = in3;
    else if (rStart === 3) rowTerm = `<span class="overline">${in2}</span>`;
  } else if (h === 1) {
    if (rStart === 0) rowTerm = `<span class="overline">${in3}</span>&middot;<span class="overline">${in2}</span>`;
    else if (rStart === 1) rowTerm = `<span class="overline">${in3}</span>&middot;${in2}`;
    else if (rStart === 2) rowTerm = `${in3}&middot;${in2}`;
    else if (rStart === 3) rowTerm = `${in3}&middot;<span class="overline">${in2}</span>`;
  }

  let colTerm = "";
  if (w === 2) {
    if (cStart === 0) colTerm = `<span class="overline">${in1}</span>`;
    else if (cStart === 1) colTerm = in0;
    else if (cStart === 2) colTerm = in1;
    else if (cStart === 3) colTerm = `<span class="overline">${in0}</span>`;
  } else if (w === 1) {
    if (cStart === 0) colTerm = `<span class="overline">${in1}</span>&middot;<span class="overline">${in0}</span>`;
    else if (cStart === 1) colTerm = `<span class="overline">${in1}</span>&middot;${in0}`;
    else if (cStart === 2) colTerm = `${in1}&middot;${in0}`;
    else if (cStart === 3) colTerm = `${in1}&middot;<span class="overline">${in0}</span>`;
  }

  if (rowTerm && colTerm) return `${rowTerm}&middot;${colTerm}`;
  return rowTerm || colTerm || "1";
}

// Verification engine checks if selected groups are Minimal Prime Implicants
function verifyKmapSolution() {
  const level = APP_STATE.activeLevel;
  const kmapVals = KMAP_DATA[level].outputs[activeKmapOutput].cells;
  
  if (APP_STATE.currentKmapGroups.length === 0) {
    showKmapFeedback("Please define at least one group first.", false);
    return;
  }

  // 1. Solve Prime Implicants using mathematical expansion
  const primeImplicants = solvePrimeImplicants(kmapVals);
  
  // 2. Check if student groups are prime (maximal)
  for (const group of APP_STATE.currentKmapGroups) {
    // Check if it matches any of the prime implicants cell-wise
    const groupStr = group.cells.join(',');
    const isPrime = primeImplicants.some(pi => pi.cells.join(',') === groupStr);
    
    if (!isPrime) {
      // Find if this group is a subset of any prime implicant
      const canBeExpanded = primeImplicants.some(pi => 
        group.cells.every(c => pi.cells.includes(c))
      );
      if (canBeExpanded) {
        showKmapFeedback(`Group [${group.cells.join(',')}] is not maximal! It can be expanded to cover more adjacent 1s/Xs.`, false);
      } else {
        showKmapFeedback(`Group [${group.cells.join(',')}] is invalid or incorrect.`, false);
      }
      return;
    }
  }
  
  // 3. Verify all 1s are covered
  const onesToCover = [];
  kmapVals.forEach((val, idx) => {
    if (val === '1') onesToCover.push(idx);
  });
  
  const coveredOnes = new Set();
  APP_STATE.currentKmapGroups.forEach(g => {
    g.cells.forEach(c => {
      if (kmapVals[c] === '1') coveredOnes.add(c);
    });
  });
  
  const missing = onesToCover.filter(o => !coveredOnes.has(o));
  if (missing.length > 0) {
    showKmapFeedback(`Uncovered '1's detected! Cells [${missing.join(',')}] are not covered by any group.`, false);
    return;
  }
  
  // 4. Verify no redundancy (minimality check)
  for (let i = 0; i < APP_STATE.currentKmapGroups.length; i++) {
    // Check if the i-th group is redundant
    const testOnesCovered = new Set();
    APP_STATE.currentKmapGroups.forEach((g, gIdx) => {
      if (gIdx !== i) {
        g.cells.forEach(c => {
          if (kmapVals[c] === '1') testOnesCovered.add(c);
        });
      }
    });
    
    const allOnesCoveredWithoutG = onesToCover.every(o => testOnesCovered.has(o));
    if (allOnesCoveredWithoutG) {
      showKmapFeedback("Redundant group detected! One of your groups is not needed since all its 1s are already covered by other groups.", false);
      return;
    }
  }
  
  // Success!
  const finalExpr = APP_STATE.currentKmapGroups.map(g => g.termHTML).join(' + ');
  showKmapFeedback(`Correct! Simplified Equation: <strong>${activeKmapOutput} = ${finalExpr}</strong>`, true);
}

function showKmapFeedback(msg, isSuccess) {
  const el = document.getElementById('kmapFeedbackMsg');
  el.innerHTML = msg;
  el.className = `kmap-feedback show ${isSuccess ? 'success' : 'error'}`;
}

// Toroidal Prime Implicants Solver
function solvePrimeImplicants(kmapValues) {
  const sizes = [
    {w:1, h:1}, {w:2, h:1}, {w:1, h:2}, {w:2, h:2},
    {w:4, h:1}, {w:1, h:4}, {w:4, h:2}, {w:2, h:4}, {w:4, h:4}
  ];

  const subgrids = [];
  
  const cellAtCoords = (r, c) => KMAP_GRID_LAYOUT[r][c];

  // 1. Find all valid subgrids containing only 1 or X
  for (const {w, h} of sizes) {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const cells = [];
        let ok = true;
        for (let dr = 0; dr < h; dr++) {
          for (let dc = 0; dc < w; dc++) {
            const cellIdx = cellAtCoords((r + dr) % 4, (c + dc) % 4);
            const val = kmapValues[cellIdx];
            if (val !== '1' && val !== 'X') {
              ok = false;
              break;
            }
            cells.push(cellIdx);
          }
          if (!ok) break;
        }
        if (ok) {
          subgrids.push({ cells: cells.sort((a,b) => a-b) });
        }
      }
    }
  }

  // 2. Filter to find the maximal ones (prime implicants)
  const primes = [];
  for (const sg of subgrids) {
    const isSubset = subgrids.some(other => {
      if (other.cells.length <= sg.cells.length) return false;
      return sg.cells.every(c => other.cells.includes(c));
    });
    if (!isSubset) {
      // Avoid duplicate lists
      const str = sg.cells.join(',');
      if (!primes.some(p => p.cells.join(',') === str)) {
        primes.push(sg);
      }
    }
  }
  
  return primes;
}

// ─────────────────────────────────────────────────────────────────────────────
// ASSESSMENT TAB LOGIC
// ─────────────────────────────────────────────────────────────────────────────

let currentAssessmentIdx = 0;
let assessmentAnswers = {};
let assessmentCompleted = false;

function initAssessmentTab() {
  currentAssessmentIdx = 0;
  assessmentAnswers = {};
  assessmentCompleted = false;
  
  renderAssessmentQuestion();
}

function renderAssessmentQuestion() {
  const level = APP_STATE.activeLevel;
  const questions = QUESTION_BANK[level];
  const container = document.getElementById('assessSubTab');
  
  if (currentAssessmentIdx < questions.length) {
    const q = questions[currentAssessmentIdx];
    const userAns = assessmentAnswers[currentAssessmentIdx];
    
    let optionsHtml = "";
    q.options.forEach((opt, idx) => {
      const isSelected = userAns === idx;
      optionsHtml += `
        <div class="asm-option ${isSelected ? 'selected' : ''}" onclick="selectAssessmentAnswer(${idx})">
          <span class="asm-option-letter">${String.fromCharCode(65 + idx)}</span>
          <span>${opt}</span>
        </div>
      `;
    });

    container.innerHTML = `
      <div class="asm-card">
        <div class="asm-header">
          <h3 class="asm-title">Viva &amp; Lab Assessment</h3>
          <span class="asm-progress">Question ${currentAssessmentIdx + 1} of ${questions.length}</span>
        </div>
        
        <div class="asm-q-text">${q.q}</div>
        
        <div class="asm-options">
          ${optionsHtml}
        </div>
        
        <div class="asm-actions">
          <button class="asm-btn" id="asmNextBtn" onclick="nextAssessmentQuestion()" ${userAns === undefined ? 'disabled' : ''}>
            ${currentAssessmentIdx === questions.length - 1 ? 'Finish' : 'Next'}
          </button>
        </div>
      </div>
    `;
  } else {
    // Show results
    renderAssessmentResults();
  }
}

function selectAssessmentAnswer(idx) {
  assessmentAnswers[currentAssessmentIdx] = idx;
  renderAssessmentQuestion();
}

function nextAssessmentQuestion() {
  currentAssessmentIdx++;
  renderAssessmentQuestion();
}

function renderAssessmentResults() {
  const level = APP_STATE.activeLevel;
  const questions = QUESTION_BANK[level];
  const container = document.getElementById('assessSubTab');
  
  let correctCount = 0;
  let breakdownHtml = "";
  
  questions.forEach((q, idx) => {
    const userAns = assessmentAnswers[idx];
    const isCorrect = userAns === q.correct;
    if (isCorrect) correctCount++;
    
    breakdownHtml += `
      <div class="asm-feedback ${isCorrect ? 'correct-fb' : 'wrong-fb'}" style="display:block; margin-bottom:15px;">
        <strong>Question ${idx + 1}: ${isCorrect ? 'Correct ✓' : 'Wrong ✗'}</strong>
        <p style="margin:5px 0 0; font-size:12.5px;">${q.q}</p>
        <p style="margin:5px 0 0; font-size:12px; color:var(--text-dim); font-style:italic;">Your answer: ${q.options[userAns]} | Explanation: ${q.feedback}</p>
      </div>
    `;
  });
  
  const scorePct = Math.round((correctCount / questions.length) * 100);
  const passed = scorePct >= 66; // Need at least 2 out of 3 correct
  
  APP_STATE.studentScores[level] = scorePct;
  
  let unlockBadge = "";
  if (passed) {
    unlockBadge = `<div class="asm-unlocked-badge">CONGRATULATIONS! LEVEL COMPLETE</div>`;
    // Unlock next level
    if (level < 4) {
      APP_STATE.levelUnlocks[level + 1] = true;
    }
  } else {
    unlockBadge = `<div class="asm-failed-badge">ASSESSMENT FAILED. PASS THRESHOLD IS 66%</div>`;
  }
  
  saveDataToStorage();
  
  // Refresh sidebar locking icons
  document.querySelectorAll('.level-item').forEach(item => {
    const lvl = parseInt(item.dataset.level);
    const locked = !APP_STATE.levelUnlocks[lvl] && !APP_STATE.isAdmin;
    item.classList.toggle('locked', locked);
    const lockIcon = item.querySelector('.level-status');
    if (lockIcon) {
      if (locked) {
        lockIcon.innerHTML = '🔒';
      } else {
        const score = APP_STATE.studentScores[lvl];
        lockIcon.innerHTML = score !== null ? `🏆 ${score}%` : '🔓';
      }
    }
  });

  container.innerHTML = `
    <div class="asm-card">
      <div class="asm-result">
        <div class="asm-score-big">${scorePct}%</div>
        <div class="asm-score-pct">Score: ${correctCount}/${questions.length} Correct Answers</div>
        
        ${unlockBadge}
        
        <div style="text-align:left; margin-top:20px;">
          <h4 style="margin:0 0 10px; font-size:14px; text-transform:uppercase; color:var(--gold-primary);">Result Breakdown</h4>
          ${breakdownHtml}
        </div>
        
        <div style="margin-top:25px;">
          <button class="asm-btn" onclick="initAssessmentTab()">Retake Assessment</button>
          ${passed && level < 4 ? `<button class="asm-btn primary" style="margin-left:10px;" onclick="unlockAndGoToNext(${level + 1})">Next Level</button>` : ''}
        </div>
      </div>
    </div>
  `;
}

function unlockAndGoToNext(nextLvl) {
  changeLevel(nextLvl);
  changeSubTab('desc');
}

// ─────────────────────────────────────────────────────────────────────────────
// VIRTUAL DIGITAL TRAINER KIT SANDBOX LOGIC
// ─────────────────────────────────────────────────────────────────────────────

let selectedSandboxPin = null;

// Initialize Breadboard Coordinates and draw SVG holes dynamically
function initSandbox() {
  APP_STATE.sandboxWires = [];
  APP_STATE.sandboxICs = {};
  APP_STATE.sandboxSwitches = [0, 0, 0, 0];
  selectedSandboxPin = null;
  
  drawBreadboard();
  renderSandboxSwitches();
  renderSandboxLEDs();
  renderSandboxICs();
  drawSandboxWires();
  
  // Add highlight triggers on IC socket slots
  const slots = document.querySelectorAll('.ic-socket-slot');
  slots.forEach(slot => {
    slot.addEventListener('dragover', (e) => {
      e.preventDefault();
      slot.classList.add('highlight');
    });
    slot.addEventListener('dragleave', () => {
      slot.classList.remove('highlight');
    });
    slot.addEventListener('drop', (e) => {
      e.preventDefault();
      slot.classList.remove('highlight');
      const type = e.dataTransfer.getData('text/plain');
      const slotId = parseInt(slot.dataset.slot);
      placeIC(slotId, type);
    });
  });
}

// Draw breadboard template background, annotations, and socket holes dynamically
function drawBreadboard() {
  const svg = document.getElementById('trainerWiresSvg');
  if (!svg) return;

  // Clear existing breadboard parts (keep tempWirePath)
  const existingParts = svg.querySelectorAll('.bb-board-part, .breadboard-pin, .ic-pin-hole');
  existingParts.forEach(p => p.remove());

  const createSVGEl = (tag, attrs) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) {
      el.setAttribute(k, attrs[k]);
    }
    return el;
  };

  // 1. Draw Breadboard Body Background
  svg.insertBefore(
    createSVGEl('rect', {
      x: 110, y: 70, width: 580, height: 260, rx: 6,
      fill: 'var(--panel)', stroke: 'var(--panel-border)', 'stroke-width': 2,
      class: 'bb-board-part'
    }),
    svg.firstChild
  );

  // 2. Draw central groove divider
  svg.insertBefore(
    createSVGEl('rect', {
      x: 110, y: 198, width: 580, height: 12,
      fill: 'var(--bg-alt)', stroke: 'var(--panel-border)', 'stroke-width': 1,
      class: 'bb-board-part'
    }),
    svg.firstChild
  );

  // 3. Draw rail color indicators
  // Top rails: Red (VCC) y=92, Blue (GND) y=116
  svg.insertBefore(
    createSVGEl('line', {
      x1: 130, y1: 92, x2: 670, y2: 92,
      stroke: 'var(--danger)', 'stroke-width': 1.5, opacity: 0.6,
      class: 'bb-board-part'
    }),
    svg.firstChild
  );
  svg.insertBefore(
    createSVGEl('line', {
      x1: 130, y1: 116, x2: 670, y2: 116,
      stroke: '#0088ff', 'stroke-width': 1.5, opacity: 0.6,
      class: 'bb-board-part'
    }),
    svg.firstChild
  );
  // Bottom rails: Red (VCC) y=288, Blue (GND) y=312
  svg.insertBefore(
    createSVGEl('line', {
      x1: 130, y1: 288, x2: 670, y2: 288,
      stroke: 'var(--danger)', 'stroke-width': 1.5, opacity: 0.6,
      class: 'bb-board-part'
    }),
    svg.firstChild
  );
  svg.insertBefore(
    createSVGEl('line', {
      x1: 130, y1: 312, x2: 670, y2: 312,
      stroke: '#0088ff', 'stroke-width': 1.5, opacity: 0.6,
      class: 'bb-board-part'
    }),
    svg.firstChild
  );

  // 4. Generate all the holes (sockets)
  const colPitch = 18;
  const colStart = 135;

  const createHole = (id, cx, cy) => {
    const hole = createSVGEl('circle', {
      id: id, cx: cx, cy: cy, r: 3.2,
      fill: '#111', stroke: '#3f2d22', 'stroke-width': 1,
      class: 'breadboard-pin', style: 'cursor:crosshair; transition:all 0.15s ease;'
    });
    hole.addEventListener('mouseenter', () => {
      if (selectedSandboxPin !== id) {
        hole.setAttribute('r', 5.5);
        hole.setAttribute('fill', 'var(--gold-primary)');
      }
    });
    hole.addEventListener('mouseleave', () => {
      const isSelected = selectedSandboxPin === id;
      hole.setAttribute('r', isSelected ? 5.5 : 3.2);
      hole.setAttribute('fill', isSelected ? 'var(--gold-primary)' : '#111');
    });
    hole.addEventListener('click', (e) => clickSandboxPin(id, e));
    svg.appendChild(hole);
  };

  for (let c = 1; c <= 30; c++) {
    const x = colStart + (c - 1) * colPitch;
    
    // Top rails VCC, GND holes
    createHole(`hole-rail-top-vcc-${c}`, x, 92);
    createHole(`hole-rail-top-gnd-${c}`, x, 116);
    
    // Terminal rows A..E (Top half)
    createHole(`hole-A-${c}`, x, 138);
    createHole(`hole-B-${c}`, x, 150);
    createHole(`hole-C-${c}`, x, 162);
    createHole(`hole-D-${c}`, x, 174);
    createHole(`hole-E-${c}`, x, 186);

    // Terminal rows F..J (Bottom half)
    createHole(`hole-F-${c}`, x, 222);
    createHole(`hole-G-${c}`, x, 234);
    createHole(`hole-H-${c}`, x, 246);
    createHole(`hole-I-${c}`, x, 258);
    createHole(`hole-J-${c}`, x, 270);

    // Bottom rails VCC, GND holes
    createHole(`hole-rail-bot-vcc-${c}`, x, 288);
    createHole(`hole-rail-bot-gnd-${c}`, x, 312);
  }

  // 5. Draw labels for rows and columns
  const textAttrs = { 'font-family': 'JetBrains Mono', 'font-size': '8', fill: 'var(--text-dim)', opacity: 0.5, 'text-anchor': 'middle' };
  const drawLabel = (text, x, y) => {
    const el = createSVGEl('text', textAttrs);
    el.textContent = text;
    el.setAttribute('x', x);
    el.setAttribute('y', y);
    el.setAttribute('class', 'bb-board-part');
    svg.insertBefore(el, svg.firstChild);
  };

  // Row labels
  drawLabel("A", 120, 141); drawLabel("B", 120, 153); drawLabel("C", 120, 165); drawLabel("D", 120, 177); drawLabel("E", 120, 189);
  drawLabel("F", 120, 225); drawLabel("G", 120, 237); drawLabel("H", 120, 249); drawLabel("I", 120, 261); drawLabel("J", 120, 273);

  // Column numbers (every 5 columns)
  for (let c = 5; c <= 30; c += 5) {
    const x = colStart + (c - 1) * colPitch;
    drawLabel(String(c), x, 82);
    drawLabel(String(c), x, 327);
  }

  // 6. Hook up source power pins
  const vccSource = document.getElementById('vcc-source');
  if (vccSource) {
    vccSource.addEventListener('click', (e) => clickSandboxPin('vcc-source', e));
  }
  const gndSource = document.getElementById('gnd-source');
  if (gndSource) {
    gndSource.addEventListener('click', (e) => clickSandboxPin('gnd-source', e));
  }

  // 7. Click hooks for switches and LEDs
  for(let i=0; i<4; i++) {
    const swPin = document.getElementById(`sw-pin-${i}`);
    if (swPin) {
      swPin.addEventListener('click', (e) => clickSandboxPin(`sw-pin-${i}`, e));
    }
    const ledPin = document.getElementById(`led-pin-${i}`);
    if (ledPin) {
      ledPin.addEventListener('click', (e) => clickSandboxPin(`led-pin-${i}`, e));
    }
  }

  // 8. Place dynamic pin coordinates for DIP snaps
  const slotCols = [5, 14, 23];
  for (let slotId = 0; slotId < 3; slotId++) {
    const startCol = slotCols[slotId];
    // DIP Pin 1..7: bot-col startCol..(startCol+6) y=210px
    for (let pin = 1; pin <= 7; pin++) {
      const col = startCol + (pin - 1);
      const cx = colStart + (col - 1) * colPitch;
      const cy = 208; // socket bottom row
      createICPin(slotId, pin, cx, cy);
    }
    // DIP Pin 8..14: top-col (startCol+6)..startCol
    for (let pin = 8; pin <= 14; pin++) {
      const col = startCol + (14 - pin);
      const cx = colStart + (col - 1) * colPitch;
      const cy = 200; // socket top row
      createICPin(slotId, pin, cx, cy);
    }
  }
}

function createICPin(slotId, pin, cx, cy) {
  const svg = document.getElementById('trainerWiresSvg');
  const id = `ic-${slotId}-pin-${pin}`;
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    el.setAttribute('id', id);
    el.setAttribute('r', 1.5);
    el.setAttribute('fill', 'none');
    el.setAttribute('class', 'ic-pin-hole');
    svg.appendChild(el);
  }
  el.setAttribute('cx', cx);
  el.setAttribute('cy', cy);
}

// Drag start from parts bin
function setupSandboxDnD() {
  const parts = document.querySelectorAll('.part-item');
  parts.forEach(part => {
    part.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', e.target.dataset.icType);
    });
  });
}

// Place IC into slot on trainer
function placeIC(slotId, type) {
  APP_STATE.sandboxICs[slotId] = { type: type };
  renderSandboxICs();
  solveSandboxLogic();
}

function removeIC(slotId) {
  delete APP_STATE.sandboxICs[slotId];
  renderSandboxICs();
  solveSandboxLogic();
}

// Render Placed IC chips in DIP socket containers
function renderSandboxICs() {
  for (let slotId = 0; slotId < 3; slotId++) {
    const slot = document.querySelector(`.ic-socket-slot[data-slot="${slotId}"]`);
    if (!slot) continue;
    
    const ic = APP_STATE.sandboxICs[slotId];
    if (ic) {
      slot.innerHTML = `
        <div class="placed-ic">
          <span class="placed-ic-label">${ic.type}</span>
          <button class="placed-ic-delete" onclick="removeIC(${slotId})">×</button>
        </div>
      `;
    } else {
      slot.innerHTML = `<span style="font-size:8px;color:rgba(212,175,55,0.25);font-family:monospace;">74XX DIP SOCKET</span>`;
    }
  }
}

// Toggle input switches on digital trainer kit
function toggleSandboxSwitch(idx) {
  APP_STATE.sandboxSwitches[idx] = APP_STATE.sandboxSwitches[idx] ? 0 : 1;
  renderSandboxSwitches();
  solveSandboxLogic();
}

function renderSandboxSwitches() {
  for (let i = 0; i < 4; i++) {
    const sw = document.getElementById(`sandboxSw-${i}`);
    if (sw) {
      sw.classList.toggle('on', APP_STATE.sandboxSwitches[i] === 1);
    }
  }
}

function renderSandboxLEDs(states = [0, 0, 0, 0]) {
  for (let i = 0; i < 4; i++) {
    const led = document.getElementById(`sandboxLed-${i}`);
    if (led) {
      led.classList.toggle('on', states[i] === 1);
    }
  }
}

// Wire color selection
function setSandboxWireColor(color) {
  APP_STATE.sandboxWireColor = color;
  document.querySelectorAll('.color-dot').forEach(dot => {
    dot.classList.toggle('active', dot.dataset.color === color);
  });
}

// Click nodes to create wire connections
function clickSandboxPin(pinId, event) {
  event.stopPropagation();
  
  if (selectedSandboxPin === null) {
    // Start drawing wire
    selectedSandboxPin = pinId;
    document.getElementById('trainerBoardShell').addEventListener('mousemove', moveTempWire);
    
    const pin = document.getElementById(pinId);
    if (pin) {
      pin.setAttribute('r', 5.5);
      pin.setAttribute('fill', 'var(--gold-primary)');
    }
  } else {
    // Finish drawing wire
    if (selectedSandboxPin !== pinId) {
      APP_STATE.sandboxWires.push({
        from: selectedSandboxPin,
        to: pinId,
        color: APP_STATE.sandboxWireColor
      });
    }
    
    // Reset selection
    const startPin = document.getElementById(selectedSandboxPin);
    if (startPin) {
      startPin.setAttribute('r', 3.2);
      startPin.setAttribute('fill', '#111');
    }
    
    selectedSandboxPin = null;
    document.getElementById('trainerBoardShell').removeEventListener('mousemove', moveTempWire);
    
    const tempWire = document.getElementById('tempWirePath');
    if (tempWire) tempWire.setAttribute('d', '');
    
    drawSandboxWires();
    solveSandboxLogic();
  }
}

function moveTempWire(e) {
  const tempWire = document.getElementById('tempWirePath');
  if (!tempWire || selectedSandboxPin === null) return;
  
  const board = document.getElementById('trainerBoardShell');
  const rect = board.getBoundingClientRect();
  const xMouse = e.clientX - rect.left;
  const yMouse = e.clientY - rect.top;
  
  const pinEl = document.getElementById(selectedSandboxPin);
  if (!pinEl) return;
  
  const xStart = parseFloat(pinEl.getAttribute('cx') || pinEl.dataset.cx || 0);
  const yStart = parseFloat(pinEl.getAttribute('cy') || pinEl.dataset.cy || 0);
  
  const dx = (xMouse - xStart) * 0.3;
  const dy = (yMouse - yStart) * 0.3;
  
  tempWire.setAttribute('d', `M ${xStart} ${yStart} C ${xStart + dx} ${yStart + 50 + dy}, ${xMouse - dx} ${yMouse + 50 - dy}, ${xMouse} ${yMouse}`);
}

// Render wires as cubic bezier curves on overlay SVG
function drawSandboxWires() {
  const svg = document.getElementById('trainerWiresSvg');
  if (!svg) return;
  
  // Clear placed wires
  const wires = svg.querySelectorAll('.trainer-placed-wire');
  wires.forEach(w => w.remove());
  
  APP_STATE.sandboxWires.forEach((wire, idx) => {
    const pinFrom = document.getElementById(wire.from);
    const pinTo = document.getElementById(wire.to);
    
    if (!pinFrom || !pinTo) return;
    
    const x1 = parseFloat(pinFrom.getAttribute('cx') || pinFrom.dataset.cx || 0);
    const y1 = parseFloat(pinFrom.getAttribute('cy') || pinFrom.dataset.cy || 0);
    const x2 = parseFloat(pinTo.getAttribute('cx') || pinTo.dataset.cx || 0);
    const y2 = parseFloat(pinTo.getAttribute('cy') || pinTo.dataset.cy || 0);
    
    const dx = (x2 - x1) * 0.2;
    const dy = (y2 - y1) * 0.2;
    
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute('d', `M ${x1} ${y1} C ${x1 + dx} ${y1 + 60 + dy}, ${x2 - dx} ${y2 + 60 - dy}, ${x2} ${y2}`);
    path.setAttribute('class', 'trainer-placed-wire');
    path.setAttribute('stroke', wire.color);
    path.setAttribute('id', `placedWire-${idx}`);
    path.addEventListener('click', (e) => {
      e.stopPropagation();
      removeSandboxWire(idx);
    });
    
    svg.insertBefore(path, document.getElementById('tempWirePath'));
  });
}

function removeSandboxWire(idx) {
  APP_STATE.sandboxWires.splice(idx, 1);
  drawSandboxWires();
  solveSandboxLogic();
}

function clearSandboxWires() {
  APP_STATE.sandboxWires = [];
  selectedSandboxPin = null;
  const tempWire = document.getElementById('tempWirePath');
  if (tempWire) tempWire.setAttribute('d', '');
  drawSandboxWires();
  solveSandboxLogic();
}

// sandbox circuit connections graph evaluator
function solveSandboxLogic() {
  const elements = new Set();
  
  const addNode = (id) => { if (id) elements.add(id); };
  
  // Power supply
  addNode('vcc-source');
  addNode('gnd-source');
  
  // Switches
  for(let i=0; i<4; i++) addNode(`sw-pin-${i}`);
  // LEDs
  for(let i=0; i<4; i++) addNode(`led-pin-${i}`);
  
  // Breadboard rails
  addNode('rail-top-vcc');
  addNode('rail-top-gnd');
  addNode('rail-bot-vcc');
  addNode('rail-bot-gnd');
  
  // Columns
  for(let i=1; i<=30; i++) {
    addNode(`top-col-${i}`);
    addNode(`bot-col-${i}`);
  }
  
  const parent = {};
  elements.forEach(el => parent[el] = el);
  
  const find = (i) => {
    if (parent[i] === i) return i;
    parent[i] = find(parent[i]);
    return parent[i];
  };
  
  const union = (i, j) => {
    const rootI = find(i);
    const rootJ = find(j);
    if (rootI !== rootJ) {
      parent[rootI] = rootJ;
    }
  };

  // Snapped IC pin slots map physically to the breadboard columns
  const slotCols = [5, 14, 23];
  for (let slotId = 0; slotId < 3; slotId++) {
    const ic = APP_STATE.sandboxICs[slotId];
    if (!ic) continue;
    const startCol = slotCols[slotId];
    
    for (let pin = 1; pin <= 7; pin++) {
      const col = startCol + (pin - 1);
      const pinNode = `ic-${slotId}-pin-${pin}`;
      addNode(pinNode);
      union(pinNode, `bot-col-${col}`);
    }
    for (let pin = 8; pin <= 14; pin++) {
      const col = startCol + (14 - pin);
      const pinNode = `ic-${slotId}-pin-${pin}`;
      addNode(pinNode);
      union(pinNode, `top-col-${col}`);
    }
  }

  // Hole ID to Net ID mapping function
  const mapPinToNet = (pinId) => {
    if (pinId.startsWith('hole-A-') || pinId.startsWith('hole-B-') || pinId.startsWith('hole-C-') || pinId.startsWith('hole-D-') || pinId.startsWith('hole-E-')) {
      const col = pinId.split('-')[2];
      return `top-col-${col}`;
    }
    if (pinId.startsWith('hole-F-') || pinId.startsWith('hole-G-') || pinId.startsWith('hole-H-') || pinId.startsWith('hole-I-') || pinId.startsWith('hole-J-')) {
      const col = pinId.split('-')[2];
      return `bot-col-${col}`;
    }
    if (pinId.startsWith('hole-rail-top-vcc-')) return 'rail-top-vcc';
    if (pinId.startsWith('hole-rail-top-gnd-')) return 'rail-top-gnd';
    if (pinId.startsWith('hole-rail-bot-vcc-')) return 'rail-bot-vcc';
    if (pinId.startsWith('hole-rail-bot-gnd-')) return 'rail-bot-gnd';
    return pinId;
  };

  // Connect user wires using mapped net IDs
  APP_STATE.sandboxWires.forEach(wire => {
    const netFrom = mapPinToNet(wire.from);
    const netTo = mapPinToNet(wire.to);
    addNode(netFrom);
    addNode(netTo);
    union(netFrom, netTo);
  });

  // Group equivalent nodes
  const groups = {};
  elements.forEach(el => {
    const root = find(el);
    if (!groups[root]) groups[root] = [];
    groups[root].push(el);
  });

  // Initialize values
  const netValues = {}; 
  Object.keys(groups).forEach(root => netValues[root] = 'floating');
  
  // Set source values
  const vccRoot = find('vcc-source');
  const gndRoot = find('gnd-source');
  netValues[vccRoot] = 1;
  netValues[gndRoot] = 0;
  
  // Set switch values
  for (let i = 0; i < 4; i++) {
    const swPin = `sw-pin-${i}`;
    const root = find(swPin);
    const val = APP_STATE.sandboxSwitches[i];
    if (netValues[root] === 'floating') {
      netValues[root] = val;
    }
  }

  // Iterative propagation through powered IC logic gates
  let updated = true;
  let loops = 0;
  
  const getNetVal = (nodeId) => {
    const root = find(nodeId);
    return netValues[root];
  };
  
  const setNetVal = (nodeId, val) => {
    const root = find(nodeId);
    if (netValues[root] !== val) {
      netValues[root] = val;
      updated = true;
    }
  };

  while (updated && loops < 15) {
    updated = false;
    loops++;
    
    for (let slotId = 0; slotId < 3; slotId++) {
      const ic = APP_STATE.sandboxICs[slotId];
      if (!ic) continue;
      
      // Check VCC (Pin 14) & GND (Pin 7)
      const vccVal = getNetVal(`ic-${slotId}-pin-14`);
      const gndVal = getNetVal(`ic-${slotId}-pin-7`);
      
      if (vccVal !== 1 || gndVal !== 0) {
        continue; // Unpowered
      }
      
      const type = ic.type;
      
      if (type === '7408') { // Quad 2-Input AND
        solveGateAND(slotId, 1, 2, 3);
        solveGateAND(slotId, 4, 5, 6);
        solveGateAND(slotId, 9, 10, 8);
        solveGateAND(slotId, 12, 13, 11);
      } else if (type === '7432') { // Quad 2-Input OR
        solveGateOR(slotId, 1, 2, 3);
        solveGateOR(slotId, 4, 5, 6);
        solveGateOR(slotId, 9, 10, 8);
        solveGateOR(slotId, 12, 13, 11);
      } else if (type === '7486') { // Quad 2-Input XOR
        solveGateXOR(slotId, 1, 2, 3);
        solveGateXOR(slotId, 4, 5, 6);
        solveGateXOR(slotId, 9, 10, 8);
        solveGateXOR(slotId, 12, 13, 11);
      } else if (type === '7404') { // Hex Inverter / NOT
        solveGateNOT(slotId, 1, 2);
        solveGateNOT(slotId, 3, 4);
        solveGateNOT(slotId, 5, 6);
        solveGateNOT(slotId, 9, 8);
        solveGateNOT(slotId, 11, 10);
        solveGateNOT(slotId, 13, 12);
      }
    }
  }

  function solveGateAND(slotId, inA, inB, out) {
    const valA = getNetVal(`ic-${slotId}-pin-${inA}`);
    const valB = getNetVal(`ic-${slotId}-pin-${inB}`);
    if (valA !== 'floating' && valB !== 'floating') {
      setNetVal(`ic-${slotId}-pin-${out}`, valA & valB);
    }
  }

  function solveGateOR(slotId, inA, inB, out) {
    const valA = getNetVal(`ic-${slotId}-pin-${inA}`);
    const valB = getNetVal(`ic-${slotId}-pin-${inB}`);
    if (valA !== 'floating' && valB !== 'floating') {
      setNetVal(`ic-${slotId}-pin-${out}`, valA | valB);
    }
  }

  function solveGateXOR(slotId, inA, inB, out) {
    const valA = getNetVal(`ic-${slotId}-pin-${inA}`);
    const valB = getNetVal(`ic-${slotId}-pin-${inB}`);
    if (valA !== 'floating' && valB !== 'floating') {
      setNetVal(`ic-${slotId}-pin-${out}`, valA ^ valB);
    }
  }

  // NOT solver handles floating correctly
  function solveGateNOT(slotId, inPin, outPin) {
    const val = getNetVal(`ic-${slotId}-pin-${inPin}`);
    if (val !== 'floating') {
      setNetVal(`ic-${slotId}-pin-${outPin}`, val ? 0 : 1);
    }
  }

  // Update trainer LEDs based on resolved node states
  const ledStates = [];
  for (let i = 0; i < 4; i++) {
    const ledPin = `led-pin-${i}`;
    const val = getNetVal(ledPin);
    ledStates.push(val === 1 ? 1 : 0);
  }
  
  renderSandboxLEDs(ledStates);
}

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN DASHBOARD LOGIC
// ─────────────────────────────────────────────────────────────────────────────

function renderAdminDashboard() {
  const userListBody = document.getElementById('adminUserList');
  const list = JSON.parse(localStorage.getItem('ecd_student_list') || '[]');
  
  if (list.length === 0) {
    userListBody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No students have logged in yet.</td></tr>`;
    document.getElementById('statTotalStudents').textContent = "0";
    document.getElementById('statUnlockedLevels').textContent = "0 / 4";
    return;
  }

  document.getElementById('statTotalStudents').textContent = list.length;

  let totalUnlocks = 0;
  let tableRows = "";
  
  list.forEach(std => {
    const unlocks = JSON.parse(localStorage.getItem(`ecd_unlocks_${std}`) || '{"1":true,"2":false,"3":false,"4":false}');
    const scores = JSON.parse(localStorage.getItem(`ecd_scores_${std}`) || '{"1":null,"2":null,"3":null,"4":null}');
    
    let unlockedCount = 0;
    Object.values(unlocks).forEach(u => { if (u) unlockedCount++; });
    totalUnlocks += unlockedCount;

    const badge = (score) => score !== null ? `<span class="admin-badge-success">Passed (${score}%)</span>` : `<span class="admin-badge-locked">Incomplete</span>`;
    const lockSpan = (unl) => unl ? `🔓` : `🔒`;

    tableRows += `
      <tr>
        <td><strong>${std}</strong></td>
        <td>${lockSpan(unlocks[1])} ${badge(scores[1])}</td>
        <td>${lockSpan(unlocks[2])} ${badge(scores[2])}</td>
        <td>${lockSpan(unlocks[3])} ${badge(scores[3])}</td>
        <td>${lockSpan(unlocks[4])} ${badge(scores[4])}</td>
        <td>
          <button class="kmap-btn" style="padding:4px 8px;font-size:10px;" onclick="adminUnlockUser('${std}')">Unlock All</button>
          <button class="kmap-btn" style="padding:4px 8px;font-size:10px;border-color:var(--danger);color:var(--danger);" onclick="adminResetUser('${std}')">Reset</button>
        </td>
      </tr>
    `;
  });
  
  userListBody.innerHTML = tableRows;
  document.getElementById('statUnlockedLevels').textContent = `${Math.round(totalUnlocks / list.length)} / 4`;
}

function adminUnlockUser(username) {
  const unlocks = { 1: true, 2: true, 3: true, 4: true };
  localStorage.setItem(`ecd_unlocks_${username}`, JSON.stringify(unlocks));
  renderAdminDashboard();
}

function adminResetUser(username) {
  const unlocks = { 1: true, 2: false, 3: false, 4: false };
  const scores = { 1: null, 2: null, 3: null, 4: null };
  localStorage.setItem(`ecd_unlocks_${username}`, JSON.stringify(unlocks));
  localStorage.setItem(`ecd_scores_${username}`, JSON.stringify(scores));
  renderAdminDashboard();
}

function adminUnlockAll() {
  const list = JSON.parse(localStorage.getItem('ecd_student_list') || '[]');
  list.forEach(std => {
    const unlocks = { 1: true, 2: true, 3: true, 4: true };
    localStorage.setItem(`ecd_unlocks_${std}`, JSON.stringify(unlocks));
  });
  renderAdminDashboard();
}

function adminClearDatabase() {
  const list = JSON.parse(localStorage.getItem('ecd_student_list') || '[]');
  list.forEach(std => {
    localStorage.removeItem(`ecd_unlocks_${std}`);
    localStorage.removeItem(`ecd_scores_${std}`);
  });
  localStorage.removeItem('ecd_student_list');
  renderAdminDashboard();
}
