
console.log("SMARTMATE AI LOADED");

// HTML ELEMENTS
const input = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");
const sendBtn = document.getElementById("send-btn");
const stopBtn = document.getElementById("stop-btn");
const voiceBtn = document.getElementById("voice-btn");
const newChatBtn = document.getElementById("new-chat-btn");
const historyBox = document.getElementById("chat-history");
const chatSearch = document.getElementById("chat-search");
const clearHistoryBtn = document.getElementById("clear-history-btn");
const themeBtn = document.getElementById("theme-btn");
const downloadChatBtn = document.getElementById("download-chat-btn");
const uploadBtn = document.getElementById("upload-btn");
const fileUpload = document.getElementById("file-upload");

let currentController = null;
let chats = [];

try {
    chats = JSON.parse(localStorage.getItem("smartmate_chats")) || [];
} catch (error) {
    chats = [];
}

let currentChatId = null;
let editingMessageIndex = null;
let uploadedFileText = "";

// FILE UPLOAD
uploadBtn.addEventListener("click", function() {
    fileUpload.click();
});

fileUpload.addEventListener("change", async function() {
    const file = this.files[0];

    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    uploadBtn.disabled = true;

    try {
        const response = await fetch("/upload", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Upload failed");
        }

        uploadedFileText = data.text;

        uploadBtn.textContent = "✅";
        uploadBtn.title = file.name;

        alert("File uploaded successfully!");

    } catch (error) {
        alert(error.message);

    } finally {
        uploadBtn.disabled = false;
        fileUpload.value = "";
    }
});

// SAVE CHATS
function saveChats() {
    localStorage.setItem("smartmate_chats", JSON.stringify(chats));
}

// CREATE ID
function createId() {
    return Date.now().toString();
}

// DISPLAY MESSAGES
function renderMessages(messages) {
    chatBox.innerHTML = "";

    if (messages.length === 0) {
        const welcome = document.createElement("div");
        welcome.className = "welcome";

        welcome.innerHTML = `
            <div class="welcome-icon">✦</div>
            <h1>Hello! I'm SmartMate.</h1>
            <p>How can I help you today?</p>

            <div class="suggestion-cards">
                <button class="suggestion-card"
                    data-prompt="Teach me Python programming with examples.">
                    <span>🐍</span>
                    <strong>Python Programming</strong>
                    <small>Learn Python step by step</small>
                </button>

                <button class="suggestion-card"
                    data-prompt="Help me prepare for a Python Developer interview.">
                    <span>💼</span>
                    <strong>Interview Preparation</strong>
                    <small>Practice interview questions</small>
                </button>

                <button class="suggestion-card"
                    data-prompt="Help me write a professional email.">
                    <span>✉️</span>
                    <strong>Email Writing</strong>
                    <small>Create professional emails</small>
                </button>

                <button class="suggestion-card"
                    data-prompt="Explain an interesting topic to me.">
                    <span>💡</span>
                    <strong>General Questions</strong>
                    <small>Explore something new</small>
                </button>
            </div>
        `;

        chatBox.appendChild(welcome);
        return;
    }

    messages.forEach(function(msg, index) {
        addMessage(msg.text, msg.type, index);
    });
}

// ADD MESSAGE
function addMessage(message, type, index = null) {
    const div = document.createElement("div");
    div.className = type + "-message";

    const text = document.createElement("div");

    if (type === "bot" && typeof marked !== "undefined") {
        text.innerHTML = marked.parse(message || "No response received.");

        if (typeof hljs !== "undefined") {
            text.querySelectorAll("pre code").forEach(function(block) {
                hljs.highlightElement(block);
            });
        }
    } else {
        text.textContent = message || "No response received.";
    }

    div.appendChild(text);

    // COPY BUTTON
    if (type === "bot") {
        const copyBtn = document.createElement("button");
        copyBtn.className = "copy-btn";
        copyBtn.textContent = "📋 Copy";

        copyBtn.addEventListener("click", async function() {
            try {
                await navigator.clipboard.writeText(message || "");
                copyBtn.textContent = "✅ Copied!";

                setTimeout(function() {
                    copyBtn.textContent = "📋 Copy";
                }, 2000);

            } catch (error) {
                copyBtn.textContent = "Copy failed";
            }
        });

        div.appendChild(copyBtn);

        // REGENERATE BUTTON
        const regenerateBtn = document.createElement("button");
        regenerateBtn.className = "regenerate-btn";
        regenerateBtn.textContent = "🔄 Regenerate";
        regenerateBtn.title = "Regenerate response";

        regenerateBtn.addEventListener("click", function() {
            regenerateResponse(index);
        });

        div.appendChild(regenerateBtn);
    }

    // EDIT BUTTON
    if (type === "user") {
        const editBtn = document.createElement("button");

        editBtn.className = "edit-btn";
        editBtn.textContent = "✏️ Edit";
        editBtn.title = "Edit message";

        editBtn.addEventListener("click", function() {
            editingMessageIndex = index;
            input.value = message;
            input.focus();
        });

        div.appendChild(editBtn);
    }

    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// REGENERATE RESPONSE
function regenerateResponse(index) {
    const chat = chats.find(function(c) {
        return c.id === currentChatId;
    });

    if (!chat || sendBtn.disabled) return;

    if (index === null || chat.messages[index]?.type !== "bot") {
        return;
    }

    const userIndex = index - 1;

    if (userIndex < 0 || chat.messages[userIndex].type !== "user") {
        return;
    }

    const previousMessage = chat.messages[userIndex].text;

    chat.messages = chat.messages.slice(0, userIndex);

    saveChats();
    renderMessages(chat.messages);

    input.value = previousMessage;
    sendMessage();
}

// DOWNLOAD CHAT
function downloadChat() {
    const chat = chats.find(function(c) {
        return c.id === currentChatId;
    });

    if (!chat || chat.messages.length === 0) {
        alert("No conversation to download!");
        return;
    }

    let content = "SMARTMATE AI CHAT\n";
    content += "====================\n\n";

    chat.messages.forEach(function(msg) {
        const role = msg.type === "user" ? "You" : "SmartMate";

        content += role + ":\n";
        content += msg.text + "\n\n";
    });

    const blob = new Blob([content], {
        type: "text/plain"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = chat.title + ".txt";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
}

// CHAT HISTORY
function renderHistory() {
    historyBox.innerHTML = "";

    const searchText = chatSearch.value.toLowerCase();

    chats
        .filter(function(chat) {
            return (
                chat.title.toLowerCase().includes(searchText) ||
                chat.messages.some(function(msg) {
                    return msg.text.toLowerCase().includes(searchText);
                })
            );
        })
        .slice()
        .reverse()
        .forEach(function(chat) {
            const wrapper = document.createElement("div");
            wrapper.className = "history-wrapper";

            // OPEN CHAT BUTTON
            const button = document.createElement("button");
            button.type = "button";
            button.className = "history-item";
            button.textContent = "💬 " + chat.title;
            button.dataset.action = "open";
            button.dataset.id = chat.id;

            if (chat.id === currentChatId) {
                button.classList.add("selected");
            }

            // RENAME BUTTON
            const renameBtn = document.createElement("button");
            renameBtn.type = "button";
            renameBtn.className = "rename-chat-btn";
            renameBtn.textContent = "✏️";
            renameBtn.title = "Rename chat";
            renameBtn.dataset.action = "rename";
            renameBtn.dataset.id = chat.id;

            // DELETE BUTTON
            const deleteBtn = document.createElement("button");
            deleteBtn.type = "button";
            deleteBtn.className = "delete-chat-btn";
            deleteBtn.textContent = "🗑️";
            deleteBtn.title = "Delete chat";
            deleteBtn.dataset.action = "delete";
            deleteBtn.dataset.id = chat.id;

            wrapper.appendChild(button);
            wrapper.appendChild(renameBtn);
            wrapper.appendChild(deleteBtn);

            historyBox.appendChild(wrapper);
        });
}

// CHAT HISTORY EVENT DELEGATION
historyBox.addEventListener("click", function(event) {

    const clickedButton = event.target.closest("button");

    if (!clickedButton || !historyBox.contains(clickedButton)) {
        return;
    }

    const action = clickedButton.dataset.action;
    const chatId = clickedButton.dataset.id;

    const chat = chats.find(function(c) {
        return c.id === chatId;
    });

    if (!chat) return;

    // OPEN CHAT
    if (action === "open") {
        currentChatId = chat.id;
        editingMessageIndex = null;

        renderMessages(chat.messages);
        renderHistory();
    }

    // RENAME CHAT
    else if (action === "rename") {
        event.stopPropagation();

        const newTitle = prompt("Enter new chat name:", chat.title);

        if (newTitle && newTitle.trim()) {
            chat.title = newTitle.trim();

            saveChats();
            renderHistory();
        }
    }

    // DELETE CHAT
    else if (action === "delete") {
        event.stopPropagation();

        if (!confirm("Delete this conversation?")) return;

        chats = chats.filter(function(c) {
            return c.id !== chat.id;
        });

        if (currentChatId === chat.id) {
            currentChatId = null;
            editingMessageIndex = null;
            renderMessages([]);
        }

        saveChats();
        renderHistory();
    }
});

// CLEAR HISTORY
clearHistoryBtn.addEventListener("click", function() {
    if (chats.length === 0) {
        alert("No chat history available!");
        return;
    }

    if (!confirm("Are you sure you want to delete all chat history?")) return;

    chats = [];
    currentChatId = null;
    editingMessageIndex = null;

    saveChats();
    renderMessages([]);
    renderHistory();

    alert("All chat history cleared!");
});

// NEW CHAT
newChatBtn.addEventListener("click", function() {
    currentChatId = null;
    editingMessageIndex = null;

    renderMessages([]);
    renderHistory();

    input.value = "";
    uploadedFileText = "";

    uploadBtn.innerHTML = "📎";
    uploadBtn.title = "Upload PDF or TXT";

    input.focus();
});

// SEND MESSAGE WITH STREAMING + EDIT
async function sendMessage() {
    const message = input.value.trim();

    if (message === "" || sendBtn.disabled) return;

    if (!currentChatId) {
        const newChat = {
            id: createId(),
            title: message.substring(0, 25),
            messages: []
        };

        chats.push(newChat);
        currentChatId = newChat.id;
    }

    const chat = chats.find(function(c) {
        return c.id === currentChatId;
    });

    if (!chat) return;

    // HANDLE EDITED MESSAGE
    if (editingMessageIndex !== null) {
        chat.messages = chat.messages.slice(0, editingMessageIndex);
        editingMessageIndex = null;

        renderMessages(chat.messages);
    }

    // PREVIOUS CONVERSATION
    const history = chat.messages.map(function(msg) {
        return {
            type: msg.type,
            text: msg.text
        };
    });

    // ADD CURRENT MESSAGE
    chat.messages.push({
        text: message,
        type: "user"
    });

    addMessage(message, "user", chat.messages.length - 1);

    input.value = "";
    saveChats();
    renderHistory();

    sendBtn.disabled = true;

    const typingDiv = document.createElement("div");
    typingDiv.className = "typing-indicator";
    typingDiv.innerHTML = 'SmartMate is thinking<span class="dots"></span>';

    chatBox.appendChild(typingDiv);
    chatBox.scrollTop = chatBox.scrollHeight;

    currentController = new AbortController();
    stopBtn.style.display = "inline-block";

    try {
        const response = await fetch("/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: message,
                history: history,
                document_text: uploadedFileText
            }),
            signal: currentController.signal
        });

        if (!response.ok) {
            throw new Error("Server error: " + response.status);
        }

        if (!response.body) {
            throw new Error("Streaming is not supported.");
        }

        typingDiv.remove();

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        let reply = "";

        const botDiv = document.createElement("div");
        botDiv.className = "bot-message";

        const botText = document.createElement("div");
        botDiv.appendChild(botText);

        chatBox.appendChild(botDiv);

        while (true) {
            const result = await reader.read();

            if (result.done) break;

            reply += decoder.decode(result.value, { stream: true });

            botText.textContent = reply;
            chatBox.scrollTop = chatBox.scrollHeight;
        }

        reply += decoder.decode();

        botDiv.remove();

        chat.messages.push({
            text: reply,
            type: "bot"
        });

        addMessage(reply, "bot", chat.messages.length - 1);

        saveChats();
        speak(reply);

    } catch (error) {
        typingDiv.remove();

        if (error.name === "AbortError") {
            console.log("Response generation stopped.");
        } else {
            console.error("Chat error:", error);

            addMessage(
                "Sorry! Something went wrong. Please check your server and try again.",
                "bot"
            );
        }

    } finally {
        sendBtn.disabled = false;
        stopBtn.style.display = "none";
        currentController = null;
        input.focus();
    }
}

// SUGGESTED PROMPTS
chatBox.addEventListener("click", function(event) {
    const card = event.target.closest(".suggestion-card");

    if (!card) return;

    input.value = card.dataset.prompt;
    sendMessage();
});

// CHAT SEARCH
chatSearch.addEventListener("input", function() {
    renderHistory();
});

// STOP GENERATING
stopBtn.addEventListener("click", function() {
    if (currentController) {
        currentController.abort();
    }
});

// SEND BUTTON
sendBtn.addEventListener("click", sendMessage);

// ENTER KEY
input.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        sendMessage();
    }
});

// AI VOICE REPLY
function speak(message) {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-US";

    window.speechSynthesis.speak(speech);
}

// VOICE INPUT
voiceBtn.addEventListener("click", function() {
    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        alert("Voice recognition is not supported in this browser.");
        return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = function(event) {
        input.value = event.results[0][0].transcript;
        sendMessage();
    };

    recognition.onerror = function(event) {
        alert("Voice error: " + event.error);
    };

    recognition.onstart = function() {
        voiceBtn.textContent = "🔴";
    };

    recognition.onend = function() {
        voiceBtn.textContent = "🎤";
    };

    recognition.start();
});

// DARK / LIGHT MODE
function applyTheme() {
    const isLight = localStorage.getItem("smartmate_theme") === "light";

    document.body.classList.toggle("light-mode", isLight);
    themeBtn.textContent = isLight ? "☀️" : "🌙";
}

themeBtn.addEventListener("click", function() {
    const isLight = !document.body.classList.contains("light-mode");

    document.body.classList.toggle("light-mode", isLight);

    localStorage.setItem(
        "smartmate_theme",
        isLight ? "light" : "dark"
    );

    themeBtn.textContent = isLight ? "☀️" : "🌙";
});

// LOAD PREVIOUS CHATS
if (chats.length > 0) {
    currentChatId = chats[chats.length - 1].id;
    renderMessages(chats[chats.length - 1].messages);
} else {
    renderMessages([]);
}

// INITIALIZE
renderHistory();
applyTheme();

// DOWNLOAD CHAT BUTTON
downloadChatBtn.addEventListener("click", downloadChat);

console.log("SMARTMATE AI READY");
