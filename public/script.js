// ===== SOCKET =====
let socket = io();
let targetId = null;

// ===== DOM =====
const myIdText = document.getElementById("myId");
const ipInput = document.getElementById("ipInput");
const connectBtn = document.getElementById("connectBtn");
const statusText = document.getElementById("statusText");

const msgInput = document.getElementById("msgInput");
const sendBtn = document.getElementById("sendBtn");
const chatBox = document.getElementById("chatBox");

// file inputs
const imageInput = document.getElementById("imageInput");
const fileInput = document.getElementById("fileInput");

const sendImageBtn = document.getElementById("sendImageBtn");
const sendFileBtn = document.getElementById("sendFileBtn");

// ===== SHOW MY ID =====
socket.on("your-id", (id) => {
  myIdText.textContent = id;
});

// ===== CONNECT USER =====
connectBtn.addEventListener("click", () => {
  const inputId = ipInput.value.trim();

  if (!inputId) {
    statusText.textContent = "Enter User ID";
    statusText.className = "mt-2 text-warning";
    return;
  }

  socket.emit("connect-user", inputId);
});

socket.on("connect-error", () => {
  statusText.textContent = "User not found ❌";
  statusText.className = "mt-2 text-danger";
});
// ===== CONNECTION SUCCESS =====
socket.on("connected-to", (id) => {
  if (!id) {
    statusText.textContent = "User not found ❌";
    statusText.className = "mt-2 text-danger";
    return;
  }

  targetId = id;

  statusText.textContent = "Connected ✔️";
  statusText.className = "mt-2 text-success";
});

// ===== SEND TEXT =====
function sendMessage() {
  const msg = msgInput.value.trim();

  if (!msg) return;

  if (!targetId) {
    statusText.textContent = "Connect user first!";
    statusText.className = "mt-2 text-warning";
    return;
  }

  socket.emit("private message", {
    to: targetId,
    text: msg,
  });

  appendMsg("sent", msg);
  msgInput.value = "";
}

sendBtn.addEventListener("click", sendMessage);

// enter key
msgInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    sendMessage();
  }
});

// ===== RECEIVE TEXT (FIXED) =====
socket.on("private message", (data) => {
  appendMsg("received", data.text);
});

// ===== FILE MENU =====
sendImageBtn.onclick = () => imageInput.click();
sendFileBtn.onclick = () => fileInput.click();

// ===== HANDLE FILE =====
function handleFile(input) {
  const file = input.files[0];
  if (!file || !targetId) return;

  const reader = new FileReader();

  reader.onload = () => {
    const fileData = {
      to: targetId,
      name: file.name,
      data: reader.result,
      type: file.type,
    };

    socket.emit("file", fileData);
    appendFile("sent", fileData);
  };

  reader.readAsDataURL(file);
}

imageInput.onchange = function () {
  handleFile(this);
};

fileInput.onchange = function () {
  handleFile(this);
};

// ===== RECEIVE FILE =====
socket.on("file", (file) => {
  appendFile("received", file);
});

// ===== UI MESSAGE =====
function appendMsg(type, text) {
  const div = document.createElement("div");
  div.classList.add("msg", type === "sent" ? "sent" : "received");
  div.textContent = text;

  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

// ===== UI FILE =====
function appendFile(type, file) {
  const div = document.createElement("div");
  div.classList.add("msg", type === "sent" ? "sent" : "received");

  if (file.type.startsWith("image/")) {
    const img = document.createElement("img");
    img.src = file.data;
    img.style.maxWidth = "200px";
    img.style.borderRadius = "10px";
    div.appendChild(img);
  } else {
    const link = document.createElement("a");
    link.href = file.data;
    link.target = "_blank"; // 🔥 IMPORTANT
    link.textContent = "📄 Open " + file.name;
    link.style.color = "#00bfff";
    link.style.display = "block"; // 🔥 IMPORTANT
    link.style.wordBreak = "break-all";

    div.appendChild(link);
  }

  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}
