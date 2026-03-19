import { nanoid } from "nanoid";

/* Simplified SPA pages with hash routing:
   pages: #login, #departments, #dept/:id, #func/:deptId/:funcIndex
   - Only login page visible at start.
   - Super / Direção registration logic enforced.
   - Departments shown as buttons on a separate page.
   - Functions are buttons that open a function page with Back and Logout.
*/

const DEFAULT = {
  name: "SmartTchiloca Bot",
  systemLocked: false,
  activityLog: [],
  departments: [
    { id: "alunos", title: "Departamento de Alunos", description: "Gerencia o acesso dos alunos, consultas individuais e histórico escolar.", functions: ["Consultar notas","Consultar frequência","Ver histórico escolar"], fields:["Número do aluno","Email institucional"], communicationAuthorized:["prof"], status:"Ativo", history:"Automático" },
    { id: "prof", title: "Departamento de Professores", description: "Atende demandas pedagógicas e comunicação com a direção e pedagógico.", functions: ["Lançar notas","Registrar presença","Consultar lista de alunos"], fields:["Nome do professor","Disciplinas"], communicationAuthorized:["ped","dir"], status:"Ativo", history:"Automático" },
    { id: "sec", title: "Departamento de Secretaria", description: "Responsável por matrículas, emissão de documentos e gestão cadastral.", functions:["Matricular alunos","Emitir documentos"], fields:["Nome completo","Contacto"], communicationAuthorized:["dir","fin"], status:"Ativo", history:"Automático" },
    { id: "fin", title: "Departamento Financeiro", description: "Gerencia pagamentos, relatórios e cobranças de propinas.", functions:["Registrar pagamento","Consultar dívidas"], fields:["Registros de pagamentos","Comprovantes"], communicationAuthorized:["dir","sec"], status:"Ativo", history:"Automático" },
    { id: "ped", title: "Departamento Pedagógico", description: "Acompanha desempenho, cria horários e articula com professores e direção.", functions:["Criar horários","Acompanhar desempenho"], fields:["Lista de disciplinas","Relatórios"], communicationAuthorized:["dir","prof"], status:"Ativo", history:"Automático" },
    { id: "dir", title: "Departamento de Direção", description: "Supervisiona todos os departamentos e autoriza ações críticas.", functions:["Cadastrar funcionários","Visualizar logs"], fields:["Nome","Cargo"], communicationAuthorized:["all"], status:"Ativo", history:"Automático" }
  ],
  users: [
    { id: "aluno1", pwd: "1234", type: "alunos", name: "Aluno Demo 1" },
    { id: "prof1", pwd: "1234", type: "prof", name: "Professor Demo" },
    { id: "sec1", pwd: "1234", type: "sec", name: "Secretaria Demo" },
    { id: "fin1", pwd: "1234", type: "fin", name: "Financeiro Demo" },
    { id: "ped1", pwd: "1234", type: "ped", name: "Pedagógico Demo" },
    { id: "admin", pwd: "admin", type: "dir", name: "Direção (Admin)" }
  ]
};

const LS_KEY = "smarttchiloca_data_v2";
function loadData(){ try{ const raw = localStorage.getItem(LS_KEY); return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULT)); }catch(e){return JSON.parse(JSON.stringify(DEFAULT));}}
function saveData(d){ localStorage.setItem(LS_KEY, JSON.stringify(d, null, 2)); }

let state = loadData();
let currentUser = null;

 // Page elements
const pageLogin = document.getElementById("page-login");
const pageSuperRegister = document.getElementById("page-super-register");
const pageDirRegister = document.getElementById("page-dir-register");
const pageDepartments = document.getElementById("page-departments");
const pageDeptDetail = document.getElementById("page-dept-detail");
const pageFunction = document.getElementById("page-function");

/* Login inputs (login page must only show logo, welcome, ID, Senha and Entrar) */
const loginId = document.getElementById("loginId");
const loginPwd = document.getElementById("loginPwd");
const loginBtn = document.getElementById("loginBtn");
const loginMsg = document.getElementById("loginMsg");

// Super registration inputs (on its own page)
const registerSuper = document.getElementById("registerSuper");
const superIdInput = document.getElementById("superId");
const superPwdInput = document.getElementById("superPwd");
const createSuperBtn = document.getElementById("createSuperBtn");
const superMsg = document.getElementById("superMsg");

// Direção registration inputs (on its own page)
const registerDir = document.getElementById("registerDir");
const dirIdInput = document.getElementById("dirId");
const dirPwdInput = document.getElementById("dirPwd");
const createDirBtn = document.getElementById("createDirBtn");
const dirMsg = document.getElementById("dirMsg");

 // Departments page elements
const deptButtons = document.getElementById("deptButtons");
const userInfo = document.getElementById("userInfo");
const backFromDept = document.getElementById("backFromDept");
const logoutBtnTop = document.getElementById("logoutBtnTop");

 // Dept detail
const deptTitleMain = document.getElementById("deptTitleMain");
const deptDescText = document.getElementById("deptDescText");
const funcButtons = document.getElementById("funcButtons");
const backFromDetail = document.getElementById("backFromDetail");
const deptHeader = document.getElementById("deptHeader");

// Function page
const funcTitle = document.getElementById("funcTitle");
const funcDesc = document.getElementById("funcDesc");
const executeFunc = document.getElementById("executeFunc");
const funcMsg = document.getElementById("funcMsg");
const backFromFunction = document.getElementById("backFromFunction");
const funcHeader = document.getElementById("funcHeader");

function superExists(){ return (state.users||[]).some(u=>u.type==="super"); }
function dirExists(){ return (state.users||[]).some(u=>u.type==="dir"); }

/* update header with user info and show/hide (now shows only Nome placeholder on initial screen).
   Also ensure the top "Sair" button is only visible when a user is logged in (not on the login page). */
function updateHeader(){
  const hb = document.getElementById("headerBar");
  const ui = document.getElementById("headerUserInfo");
  if(!hb || !ui) return;
  // ensure logout button element reference if present
  const logoutBtn = document.getElementById("logoutBtnTop");

  if(currentUser){
    hb.classList.remove("hidden");
    ui.textContent = `Nome: ${currentUser.name || "—"} | ID: ${currentUser.id || "—"} | Função: ${currentUser.type === "super" ? "Super Admin" : (currentUser.type === "dir" ? "Direção" : currentUser.type)}`;
    if(logoutBtn) logoutBtn.style.display = ""; // show logout when logged in
  } else {
    // when no user logged in, show header only when Super and Direção exist, but do not display a "Nome" placeholder
    if(superExists() && dirExists()){
      hb.classList.remove("hidden");
      ui.textContent = ``;
    } else {
      hb.classList.add("hidden");
    }
    // always hide logout button when not logged in (ensures login page has no "Sair")
    if(logoutBtn) logoutBtn.style.display = "none";
  }
}

function showPage(id){
  // hide all .page sections then show the requested one (ensures only one page visible)
  document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
  if(!id) return;
  // map friendly ids to section ids
  const mapping = {
    "login":"page-login",
    "departments":"page-departments",
    "dept":"page-dept-detail",
    "func":"page-function",
    "super-register":"page-super-register",
    "dir-register":"page-dir-register"
  };
  const target = mapping[id] || id;
  const el = document.getElementById(target);
  if(el) el.classList.remove("hidden");
}

function decideAndShowPage(){
  // update header each time we decide page visibility
  updateHeader();
  // Centralized single IF-based decision for which single page must be visible.
  // Priority:
  // 1) If no Super -> only Super registration page
  // 2) Else if no Direção -> only Direção registration page
  // 3) Else if not logged in -> only Login page
  // 4) Else -> show departments or specific dept/func via hash (but still only one page at a time)
  if(!superExists()){
    // force Super Admin registration (single page)
    showPage("super-register");
    if(location.hash !== "#super-register") location.hash = "#super-register";
    return;
  }
  if(!dirExists()){
    // force Direção registration (single page)
    showPage("dir-register");
    if(location.hash !== "#dir-register") location.hash = "#dir-register";
    return;
  }
  // both Super and Direção exist
  if(!currentUser){
    // force login (single page)
    showPage("login");
    if(location.hash !== "#login") location.hash = "#login";
    return;
  }
  // logged-in user: allow navigation to dept/func or departments but still one page at a time
  const h = location.hash || "#departments";
  if(h.startsWith("#departments")){
    renderDepartments();
  } else if(h.startsWith("#dept/")){
    const parts = h.split("/");
    // hash format: "#dept/ID" -> parts = ["#dept", "ID"]
    const id = parts[1];
    if(id) renderDeptDetail(id);
    else renderDepartments();
  } else if(h.startsWith("#func/")){
    const parts = h.split("/");
    // hash format: "#func/DEPT_ID/INDEX" -> parts = ["#func", "DEPT_ID", "INDEX"]
    const deptId = parts[1];
    const fnIdx = parts[2] ? parseInt(parts[2],10) : 0;
    if(deptId) openFunctionPage(deptId, fnIdx);
    else renderDepartments();
  } else {
    // default fallback to departments for logged users
    location.hash = "#departments";
    renderDepartments();
  }
}

/* Registration handlers and auth: guard all listeners so missing elements won't break execution,
   and ensure routing runs on load so buttons attached during init always work. */
if (createSuperBtn) {
  createSuperBtn.addEventListener("click", () => {
    // Prevent creation if a Super already exists (only one Super Admin allowed)
    if (superExists()) {
      superMsg.style.color = "crimson";
      // If Direção doesn't exist yet, ask Super to register Direção; otherwise ask to login
      if (!dirExists()) {
        superMsg.textContent = "Já existe um Super Admin. Registre a Direção.";
        setTimeout(() => { superMsg.textContent = ""; location.hash = "#dir-register"; }, 800);
      } else {
        superMsg.textContent = "Já existe um Super Admin. Faça login.";
        setTimeout(() => { superMsg.textContent = ""; location.hash = "#login"; }, 800);
      }
      return;
    }

    const id = (superIdInput.value || "").trim();
    const name = "Super Admin";
    const pwd = (superPwdInput.value || "").trim();
    superMsg.textContent = "";
    if (!id || !pwd) { superMsg.textContent = "Informe ID e senha."; return; }
    if ((state.users || []).some(u => u.id === id)) { superMsg.textContent = "ID já existe."; return; }

    state.users = state.users || [];
    state.users.push({ id, pwd, type: "super", name });
    saveData(state);
    superMsg.style.color = "green";
    superMsg.textContent = "Super Admin criado.";
    setTimeout(() => {
      superMsg.textContent = "";
      // After creating the single Super, force Direção registration if missing
      if (!dirExists()) location.hash = "#dir-register";
      else location.hash = "#login";
    }, 800);
  });
}

if (createDirBtn) {
  createDirBtn.addEventListener("click", () => {
    const id = (dirIdInput.value || "").trim();
    const name = "Direção";
    const pwd = (dirPwdInput.value || "").trim();
    dirMsg.textContent = "";
    if (!id || !pwd) { dirMsg.textContent = "Informe ID e senha."; return; }
    if ((state.users || []).some(u => u.id === id)) { dirMsg.textContent = "ID já existe."; return; }
    state.users = state.users || [];
    state.users.push({ id, pwd, type: "dir", name });
    saveData(state);
    dirMsg.style.color = "green";
    dirMsg.textContent = "Direção criada.";
    setTimeout(() => {
      dirMsg.textContent = "";
      location.hash = "#login";
    }, 800);
  });
}

// Auth helper
function attemptLogin(id, pwd) {
  const u = (state.users || []).find(x => x.id === id && x.pwd === pwd);
  if (!u) return null;
  if (state.systemLocked && u.type !== "super") return "locked";
  return u;
}

if (loginBtn) {
  loginBtn.addEventListener("click", () => {
    const id = (loginId.value || "").trim();
    const pwd = loginPwd.value || "";
    if (!id || !pwd) { loginMsg.textContent = "Informe ID e senha."; return; }
    const res = attemptLogin(id, pwd);
    if (res === "locked") { loginMsg.textContent = "Sistema indisponível."; return; }
    if (!res) { loginMsg.textContent = "Credenciais inválidas."; return; }
    currentUser = { id: res.id, name: res.name, type: res.type };
    loginMsg.textContent = "";
    if (currentUser.type === "super" || currentUser.type === "dir") {
      location.hash = "#departments";
    } else {
      location.hash = `#dept/${currentUser.type}`;
    }
  });
}

// Ensure routing runs on initial load as well (so buttons and pages are consistent)
window.addEventListener("load", () => decideAndShowPage());



/* Hashchange routing now funnels through decideAndShowPage which enforces
   the single-page IF rules and prevents multiple pages being visible at once. */
window.addEventListener("hashchange", () => {
  decideAndShowPage();
});

// Departments page render
function renderDepartments(){
  showPage("departments");
  userInfo.textContent = `${currentUser.name} (${currentUser.id}) — ${currentUser.type}`;
  deptButtons.innerHTML = "";
  // Super and Direção see all; others should not reach this page
  const list = state.departments || [];
  list.forEach(d=>{
    const btn = document.createElement("button");
    btn.textContent = d.title;
    btn.addEventListener("click", ()=> {
      location.hash = `#dept/${d.id}`;
    });
    deptButtons.appendChild(btn);
  });
}

// Department detail (shows functions as buttons)
function renderDeptDetail(deptId){
  const d = state.departments.find(x=>x.id===deptId);
  if(!d){ alert("Departamento não encontrado."); location.hash = "#departments"; return; }
  // Access control: if user is not super/dir and tries to open other dept, block
  if(!["super","dir"].includes(currentUser.type) && currentUser.type !== deptId){
    alert("Acesso negado ao departamento solicitado.");
    if(currentUser.type === "super" || currentUser.type === "dir") location.hash = "#departments"; else location.hash = "#login";
    return;
  }
  showPage("dept");
  deptTitleMain.textContent = d.title;
  deptDescText.textContent = d.description;
  deptHeader.textContent = `${currentUser.name} — ${currentUser.type}`;
  funcButtons.innerHTML = "";
  (d.functions||[]).forEach((fn,idx)=>{
    const b = document.createElement("button");
    b.textContent = fn;
    b.addEventListener("click", ()=> {
      location.hash = `#func/${d.id}/${idx}`;
    });
    funcButtons.appendChild(b);
  });
}

// Function page
let currentFuncContext = null;
function openFunctionPage(deptId, fnIdx){
  const d = state.departments.find(x=>x.id===deptId);
  if(!d) { alert("Departamento não encontrado."); return; }
  // access control
  if(!["super","dir"].includes(currentUser.type) && currentUser.type !== deptId){
    alert("Acesso negado.");
    location.hash = "#departments";
    return;
  }
  showPage("func");
  const fn = (d.functions||[])[fnIdx] || "Ação";
  funcTitle.textContent = `${fn} — ${d.title}`;
  funcDesc.textContent = `Executando simulação de: ${fn}`;
  funcHeader.textContent = `${currentUser.name} — ${currentUser.type}`;
  funcMsg.textContent = "";
  currentFuncContext = { deptId, fnIdx };
}

// Execute action simulation
executeFunc.addEventListener("click", ()=>{
  if(!currentFuncContext) return;
  funcMsg.textContent = "Ação simulada com sucesso.";
  // record a simple log
  state.activityLog = state.activityLog || [];
  state.activityLog.unshift({ who: currentUser.id, action: `Executou ${currentFuncContext.fnIdx} em ${currentFuncContext.deptId}`, when: new Date().toISOString() });
  if(state.activityLog.length>200) state.activityLog.length = 200;
  saveData(state);
});

// Back & Logout handlers (for every page)
backFromDept.addEventListener("click", ()=> {
  // Try to go back in history first; if there's no history, fallback to the login screen
  if (history.length > 1) {
    history.back();
    // small fallback in case hash doesn't change
    setTimeout(() => { if (location.hash === "" || location.hash === "#departments") location.hash = "#login"; }, 300);
  } else {
    location.hash = "#login";
  }
});
backFromDetail.addEventListener("click", ()=> { location.hash = "#departments"; });
backFromFunction.addEventListener("click", ()=> { location.hash = `#dept/${currentFuncContext ? currentFuncContext.deptId : currentUser.type}`; });

if (logoutBtnTop) logoutBtnTop.addEventListener("click", doLogout);

function doLogout(){
  currentUser = null;
  location.hash = "#login";
  // routing handler (hashchange) will call decideAndShowPage to render the single page
}

/* Init: use decideAndShowPage to set the single visible page, and ensure registration form nodes
   are only presented inside their dedicated pages (no mixed forms). */
(function init(){
  // Decide and show the correct single page immediately (do NOT manually toggle sub-blocks here)
  decideAndShowPage();
})();