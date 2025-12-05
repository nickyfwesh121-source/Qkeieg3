document.addEventListener("DOMContentLoaded", () => {
    loadTasks();
});

function loadTasks() {
    let taskList = document.getElementById("taskList");
    let tasks = JSON.parse(localStorage.getItem("tasks") || "[]");

    let isAdmin = localStorage.getItem("userRole") === "admin";
    let username = localStorage.getItem("loggedInUser");

    if (!username) {
        alert("Error: No username found. Please log in again.");
        window.location.href = "login.html";
        return;
    }

    // ✅ FIX: Use task_submissions instead of completedTasks
    let submissions = JSON.parse(localStorage.getItem("task_submissions") || "[]");

    // Hide tasks user already submitted
    let userSubmitted = submissions
        .filter(s => s.username === username)
        .map(s => s.taskTitle);

    tasks = tasks.filter(t => !userSubmitted.includes(t.title));

    if (tasks.length === 0) {
        taskList.innerHTML = "<p>No tasks available.</p>";
        return;
    }

    taskList.innerHTML = "";

    tasks.forEach(task => {
        // 🔥 FIX: Detect link correctly no matter what key was used
        let taskLink =
            task.link ||
            task.url ||
            task.taskLink ||
            task.website ||
            task.task_url ||
            task.taskUrl ||
            task.linkUrl ||
            "";

        let div = document.createElement("div");
        div.className = "task-card";

        div.innerHTML = `
            <h3 style="font-weight:700;margin-bottom:5px;">${task.title}</h3>

            <p>${task.description || task.desc || "No description"}</p>

            <p style="font-weight:600">
                Slots: ${(task.slots || 100) - (task.taken || 0)} remaining
            </p>

            <p style="font-weight:600; color:#28a745;">
                Reward: ₦${task.reward}
            </p>

            <button onclick="openTaskLink('${taskLink}')"
                style="background:#007bff;color:#fff;padding:8px 14px;border:none;border-radius:6px;margin-bottom:12px;">
                Open Link
            </button>

            <div>
                <label><b>Upload Screenshot:</b></label>
                <input type="file" accept="image/*" id="proof-${task.id}">
            </div>

            <label><b>Social Username (optional):</b></label>
            <input type="text" id="username-${task.id}" placeholder="@yourusername"
                style="width:100%;padding:8px;border:1px solid #ccc;border-radius:6px;">

            <button onclick="submitTask(${task.id})" id="submit-${task.id}"
                style="width:100%;background:green;color:white;padding:10px;border:none;border-radius:6px;margin-top:10px;">
                Submit Proof
            </button>

            ${isAdmin ? `
                <button onclick="editTask(${task.id})"
                    style="width:100%;background:orange;color:white;padding:10px;border:none;border-radius:6px;margin-top:10px;">
                    EDIT TASK
                </button>

                <button onclick="deleteTask(${task.id})"
                    style="width:100%;background:red;color:white;padding:10px;border:none;border-radius:6px;margin-top:10px;">
                    DELETE TASK
                </button>
            ` : ""}
        `;

        taskList.appendChild(div);
    });
}

/* ----------------------------------------------
   OPEN TASK LINK — FIXED
------------------------------------------------ */
function openTaskLink(url) {
    if (!url || url.trim() === "") {
        alert("This task has no link.");
        return;
    }

    // Add https:// automatically
    if (!url.startsWith("http")) {
        url = "https://" + url;
    }

    window.open(url, "_blank");
}

/* ----------------------------------------------
   SUBMIT TASK - FIXED
------------------------------------------------ */
function submitTask(taskId) {
    let username = localStorage.getItem("loggedInUser");
    if (!username) {
        alert("Error: Username missing. Please log in again.");
        window.location.href = "login.html";
        return;
    }

    let tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
    let task = tasks.find(t => t.id === taskId);

    if (!task) {
        alert("Task not found!");
        return;
    }

    let proofInput = document.getElementById(`proof-${taskId}`);
    if (!proofInput.files.length) {
        alert("Upload screenshot proof.");
        return;
    }

    let file = proofInput.files[0];

    // Validate file
    if (!file.type.startsWith('image/')) {
        alert("Please upload an image file!");
        return;
    }

    if (file.size > 500000) {
        alert("Image too large! Max 500KB.");
        return;
    }

    // Disable button
    let submitBtn = document.getElementById(`submit-${taskId}`);
    submitBtn.disabled = true;
    submitBtn.textContent = "Uploading...";

    let reader = new FileReader();
    
    reader.onload = function() {
        let socialUsername = document.getElementById(`username-${taskId}`).value.trim();

        // ✅ FIX: Use task_submissions (matches approval.html)
        let submissions = JSON.parse(localStorage.getItem("task_submissions") || "[]");

        submissions.push({
            id: Date.now(),
            username: username, // ✅ FIX: This is the logged in user
            taskTitle: task.title,
            taskReward: Number(task.reward),
            screenshot: file.name,
            screenshotData: reader.result, // ✅ FIX: Store actual image
            socialUsername: socialUsername || "Not provided",
            status: "Pending",
            date: new Date().toLocaleString()
        });

        localStorage.setItem("task_submissions", JSON.stringify(submissions));

        // Save transaction
        let txKey = "transactions_" + username;
        let txList = JSON.parse(localStorage.getItem(txKey) || "[]");

        txList.unshift({
            type: "Task Submission: " + task.title,
            amount: task.reward,
            status: "Pending",
            date: new Date().toLocaleString()
        });

        localStorage.setItem(txKey, JSON.stringify(txList));

        alert("Task submitted! Awaiting approval.");
        loadTasks();
    };

    reader.onerror = function() {
        alert("Error uploading image. Try again.");
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Proof";
    };

    reader.readAsDataURL(file);
}

/* ----------------------------------------------
   DELETE TASK (ADMIN)
------------------------------------------------ */
function deleteTask(taskId) {
    if (!confirm("Delete this task?")) return;
    
    let tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
    tasks = tasks.filter(t => t.id !== taskId);
    localStorage.setItem("tasks", JSON.stringify(tasks));
    alert("Task deleted.");
    loadTasks();
}

/* ----------------------------------------------
   EDIT TASK (ADMIN)
------------------------------------------------ */
function editTask(taskId) {
    let tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
    let task = tasks.find(t => t.id === taskId);

    if (!task) return alert("Task not found!");

    let newTitle = prompt("Edit Title:", task.title);
    if (!newTitle) return;

    let newDesc = prompt("Edit Description:", task.description || task.desc);
    if (!newDesc) return;

    let newReward = prompt("Edit Reward:", task.reward);
    if (!newReward) return;

    let newLink = prompt("Edit Link:", task.link);
    if (!newLink) return;

    let newSlots = prompt("Edit Slots:", task.slots || 100);
    if (!newSlots) return;

    task.title = newTitle;
    task.description = newDesc;
    task.reward = Number(newReward);
    task.link = newLink;
    task.slots = Number(newSlots);

    localStorage.setItem("tasks", JSON.stringify(tasks));

    alert("Task updated successfully!");
    loadTasks();
}