
// =================================
// STUDENT PRODUCTIVITY HUB
// =================================

// Load saved data
let assignments = JSON.parse(localStorage.getItem("assignments")) || [];
let quizzes = JSON.parse(localStorage.getItem("quizzes")) || [];
let subjects = JSON.parse(localStorage.getItem("subjects")) || [];
let projects = JSON.parse(localStorage.getItem("projects")) || [];
let timetable = JSON.parse(localStorage.getItem("timetable")) || [];
let studyTasks = JSON.parse(localStorage.getItem("studyTasks")) || [];

let attendanceTarget = Number(localStorage.getItem("attendanceTarget")) || 75;
let attendance = JSON.parse(localStorage.getItem("attendance")) || [];

let attendanceViewDate = todayDate();

// =================================
// SAVE HELPER
// =================================

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// =================================
// CREATE ELEMENTS
// =================================

function createElement(tag, text, className) {
    const element = document.createElement(tag);
    element.textContent = text;

    if (className) {
        element.className = className;
    }

    return element;
}

function createCard(title, details) {
    const card = document.createElement("div");
    card.className = "item-card";

    card.appendChild(createElement("h3", title));

    details.forEach(function (detail) {
        card.appendChild(createElement("p", detail));
    });

    return card;
}

function createButton(text, className, action) {
    const button = document.createElement("button");
    button.textContent = text;
    button.className = className || "";

    button.addEventListener("click", action);

    return button;
}

// =================================
// DATE HELPERS
// =================================

function todayDate() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getDayName(dateString) {
    const parts = dateString.split("-");

    const date = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
    );

    return [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday"
    ][date.getDay()];
}

// =================================
// TIMETABLE → ATTENDANCE CONNECTION
// =================================

// Automatically create attendance subjects
// from the subjects already in the timetable.

function syncSubjectsFromTimetable() {
    let changed = false;

    timetable.forEach(function (item) {
        const name = item.subject.trim();

        const exists = subjects.some(function (subject) {
            return subject.name.toLowerCase() === name.toLowerCase();
        });

        if (!exists) {
            subjects.push({
                name: name,
                id: Date.now().toString() + Math.random().toString(36).slice(2, 7)
            });

            changed = true;
        }
    });

    if (changed) {
        saveData("subjects", subjects);
    }
}

// Get unique subjects scheduled for a particular date.

function getScheduledSubjects(dateString) {
    const day = getDayName(dateString);

    const todaysClasses = timetable.filter(function (item) {
        return item.day === day;
    });

    const uniqueNames = [];

    todaysClasses.forEach(function (item) {
        const name = item.subject.trim();

        const alreadyAdded = uniqueNames.some(function (existing) {
            return existing.toLowerCase() === name.toLowerCase();
        });

        if (!alreadyAdded) {
            uniqueNames.push(name);
        }
    });

    return uniqueNames.map(function (name) {
        return subjects.find(function (subject) {
            return subject.name.toLowerCase() === name.toLowerCase();
        });
    }).filter(Boolean);
}

// =================================
// NAVIGATION
// =================================

const navLinks = document.querySelectorAll(".nav-link[data-page]");
const pages = document.querySelectorAll(".page");
const pageTitle = document.getElementById("page-title");

navLinks.forEach(function (link) {
    link.addEventListener("click", function () {
        const page = link.dataset.page;

        pages.forEach(function (section) {
            section.classList.remove("active");
        });

        navLinks.forEach(function (item) {
            item.classList.remove("active");
        });

        document.getElementById(page).classList.add("active");
        link.classList.add("active");

        pageTitle.textContent = link.textContent;

        if (page === "attendance") {
            attendanceViewDate = todayDate();
            displayAttendance();
        }
    });
});

// =================================
// THEME
// =================================

const themeButton = document.getElementById("theme-toggle");

function loadTheme() {
    const theme = localStorage.getItem("theme");

    if (theme === "dark") {
        document.body.classList.add("dark-theme");
        themeButton.textContent = "Light Mode";
    } else {
        document.body.classList.remove("dark-theme");
        themeButton.textContent = "Dark Mode";
    }
}

themeButton.addEventListener("click", function () {
    document.body.classList.toggle("dark-theme");

    const dark = document.body.classList.contains("dark-theme");

    localStorage.setItem("theme", dark ? "dark" : "light");

    themeButton.textContent = dark ? "Light Mode" : "Dark Mode";
});

loadTheme();

// =================================
// ASSIGNMENTS
// =================================

const assignmentForm = document.getElementById("assignment-form");
const assignmentList = document.getElementById("assignment-list");

function displayAssignments() {
    assignmentList.innerHTML = "";

    if (assignments.length === 0) {
        assignmentList.appendChild(
            createElement("p", "No assignments yet.", "empty-message")
        );
    }

    assignments.forEach(function (item, index) {
        const card = createCard(item.title, [
            "Subject: " + item.subject,
            "Deadline: " + item.deadline,
            "Status: " + (item.completed ? "Completed" : "Pending")
        ]);

        const actions = createElement("div", "", "item-actions");

        actions.appendChild(createButton(
            item.completed ? "Undo" : "Complete",
            "success-button",
            function () {
                assignments[index].completed = !assignments[index].completed;

                saveData("assignments", assignments);
                displayAssignments();
                updateDashboard();
            }
        ));

        actions.appendChild(createButton(
            "Delete",
            "delete-button",
            function () {
                assignments.splice(index, 1);

                saveData("assignments", assignments);
                displayAssignments();
                updateDashboard();
            }
        ));

        card.appendChild(actions);
        assignmentList.appendChild(card);
    });

    updateDashboard();
}

assignmentForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const title = document.getElementById("assignment-title").value.trim();
    const subject = document.getElementById("assignment-subject").value.trim();
    const deadline = document.getElementById("assignment-deadline").value;

    assignments.push({
        title: title,
        subject: subject,
        deadline: deadline,
        completed: false
    });

    saveData("assignments", assignments);

    assignmentForm.reset();
    displayAssignments();
});

// =================================
// QUIZZES
// =================================

const quizForm = document.getElementById("quiz-form");
const quizList = document.getElementById("quiz-list");

function displayQuizzes() {
    quizList.innerHTML = "";

    if (quizzes.length === 0) {
        quizList.appendChild(
            createElement("p", "No quizzes scheduled.", "empty-message")
        );
    }

    quizzes.forEach(function (item, index) {
        const card = createCard(item.title, [
            "Subject: " + item.subject,
            "Date: " + item.date,
            "Syllabus: " + item.syllabus
        ]);

        const actions = createElement("div", "", "item-actions");

        actions.appendChild(createButton(
            "Delete",
            "delete-button",
            function () {
                quizzes.splice(index, 1);

                saveData("quizzes", quizzes);
                displayQuizzes();
            }
        ));

        card.appendChild(actions);
        quizList.appendChild(card);
    });

    updateDashboard();
}

quizForm.addEventListener("submit", function (event) {
    event.preventDefault();

    quizzes.push({
        title: document.getElementById("quiz-title").value.trim(),
        subject: document.getElementById("quiz-subject").value.trim(),
        date: document.getElementById("quiz-date").value,
        syllabus: document.getElementById("quiz-syllabus").value.trim()
    });

    saveData("quizzes", quizzes);

    quizForm.reset();
    displayQuizzes();
});

// =================================
// ATTENDANCE
// =================================

const subjectForm = document.getElementById("subject-form");
const attendanceList = document.getElementById("attendance-list");
const targetInput = document.getElementById("attendance-target");

targetInput.value = attendanceTarget;

targetInput.addEventListener("change", function () {
    const value = Number(targetInput.value);

    if (value < 1 || value > 100 || !Number.isFinite(value)) {
        alert("Enter a target between 1 and 100.");
        targetInput.value = attendanceTarget;
        return;
    }

    attendanceTarget = value;

    localStorage.setItem("attendanceTarget", attendanceTarget);

    displayAttendance();
});

subjectForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = document.getElementById("subject-name").value.trim();

    if (subjects.some(function (subject) {
        return subject.name.toLowerCase() === name.toLowerCase();
    })) {
        alert("This subject already exists.");
        return;
    }

    subjects.push({
        name: name,
        id: Date.now().toString()
    });

    saveData("subjects", subjects);

    subjectForm.reset();
    displayAttendance();
});

function getAttendanceStats(subjectId) {
    const records = attendance.filter(function (record) {
        return record.subjectId === subjectId;
    });

    let total = 0;
    let attended = 0;

    records.forEach(function (record) {
        if (record.status === "Attended") {
            total += 1;
            attended += 1;
        }

        if (record.status === "Mixed") {
            total += 1;
            attended += 0.5;
        }

        // Day Off is excluded from the class total.
    });

    const percentage = total === 0
        ? 0
        : (attended / total) * 100;

    return {
        total: total,
        attended: attended,
        percentage: percentage
    };
}

function displayAttendance() {
    attendanceList.innerHTML = "";

    // Date selector
    const dateHeading = createElement(
        "h3",
        "Attendance for " + getDayName(attendanceViewDate)
    );

    attendanceList.appendChild(dateHeading);

    const dateInput = document.createElement("input");
    dateInput.type = "date";
    dateInput.value = attendanceViewDate;
    dateInput.style.padding = "10px";
    dateInput.style.marginBottom = "15px";

    dateInput.addEventListener("change", function () {
        if (!dateInput.value) return;

        attendanceViewDate = dateInput.value;
        displayAttendance();
    });

    attendanceList.appendChild(dateInput);

    // Get subjects from the selected day's timetable
    const todaysSubjects = getScheduledSubjects(attendanceViewDate);

    if (timetable.length === 0) {
        attendanceList.appendChild(
            createElement(
                "p",
                "Your timetable is empty. Add your classes in the Timetable section first.",
                "empty-message"
            )
        );

        return;
    }

    if (todaysSubjects.length === 0) {
        attendanceList.appendChild(
            createElement(
                "p",
                "No classes are scheduled for " + getDayName(attendanceViewDate) + ".",
                "empty-message"
            )
        );

        return;
    }

    todaysSubjects.forEach(function (subject) {
        const stats = getAttendanceStats(subject.id);

        const card = createCard(subject.name, [
            "Classes counted: " + stats.total,
            "Attendance credit: " + stats.attended,
            "Attendance: " + stats.percentage.toFixed(1) + "%"
        ]);

        const bar = createElement("div", "", "attendance-bar");
        const fill = createElement("div", "", "attendance-fill");

        fill.style.width = Math.min(stats.percentage, 100) + "%";

        bar.appendChild(fill);
        card.appendChild(bar);

        const statusText = stats.total === 0
            ? "No attendance history yet."
            : stats.percentage >= attendanceTarget
                ? "You are meeting your attendance target."
                : "Below your attendance target.";

        card.appendChild(createElement(
            "p",
            statusText,
            stats.total > 0 && stats.percentage < attendanceTarget
                ? "warning-text"
                : "success-text"
        ));

        // Find attendance for the selected date
        const existing = attendance.find(function (record) {
            return record.subjectId === subject.id &&
                record.date === attendanceViewDate;
        });

        const statusSelect = document.createElement("select");

        ["Not Marked", "Attended", "Day Off", "Mixed"].forEach(function (value) {
            const option = document.createElement("option");

            option.value = value;
            option.textContent = value;

            statusSelect.appendChild(option);
        });

        statusSelect.value = existing ? existing.status : "Not Marked";
        statusSelect.style.padding = "9px";
        statusSelect.style.margin = "12px 5px";

        const actions = createElement("div", "", "item-actions");

        // Save or update attendance
        actions.appendChild(createButton(
            "Save Status",
            "success-button",
            function () {
                const index = attendance.findIndex(function (record) {
                    return record.subjectId === subject.id &&
                        record.date === attendanceViewDate;
                });

                if (statusSelect.value === "Not Marked") {
                    if (index !== -1) {
                        attendance.splice(index, 1);
                    }
                } else {
                    const record = {
                        subjectId: subject.id,
                        date: attendanceViewDate,
                        status: statusSelect.value
                    };

                    if (index !== -1) {
                        attendance[index] = record;
                    } else {
                        attendance.push(record);
                    }
                }

                saveData("attendance", attendance);

                displayAttendance();
                updateDashboard();
            }
        ));

        // Clear attendance for selected date
        actions.appendChild(createButton(
            "Clear Date",
            "delete-button",
            function () {
                attendance = attendance.filter(function (record) {
                    return !(record.subjectId === subject.id &&
                        record.date === attendanceViewDate);
                });

                saveData("attendance", attendance);

                displayAttendance();
                updateDashboard();
            }
        ));

        card.appendChild(statusSelect);
        card.appendChild(actions);

        attendanceList.appendChild(card);
    });

    updateDashboard();
}

// =================================
// PROJECTS
// =================================

const projectForm = document.getElementById("project-form");
const projectList = document.getElementById("project-list");

projectForm.addEventListener("submit", function (event) {
    event.preventDefault();

    projects.push({
        name: document.getElementById("project-name").value.trim(),
        deadline: document.getElementById("project-deadline").value,
        completed: false
    });

    saveData("projects", projects);

    projectForm.reset();
    displayProjects();
});

function displayProjects() {
    projectList.innerHTML = "";

    if (projects.length === 0) {
        projectList.appendChild(
            createElement("p", "No projects added yet.", "empty-message")
        );
    }

    projects.forEach(function (project, index) {
        const card = createCard(project.name, [
            "Deadline: " + (project.deadline || "Not set"),
            "Status: " + (project.completed ? "Completed" : "Active")
        ]);

        const actions = createElement("div", "", "item-actions");

        actions.appendChild(createButton(
            project.completed ? "Undo" : "Complete",
            "success-button",
            function () {
                projects[index].completed = !projects[index].completed;

                saveData("projects", projects);
                displayProjects();
            }
        ));

        actions.appendChild(createButton(
            "Delete",
            "delete-button",
            function () {
                projects.splice(index, 1);

                saveData("projects", projects);
                displayProjects();
            }
        ));

        card.appendChild(actions);
        projectList.appendChild(card);
    });

    updateDashboard();
}

// =================================
// TIMETABLE
// =================================

const timetableForm = document.getElementById("timetable-form");
const timetableList = document.getElementById("timetable-list");

timetableForm.addEventListener("submit", function (event) {
    event.preventDefault();

    timetable.push({
        subject: document.getElementById("class-subject").value.trim(),
        day: document.getElementById("class-day").value,
        time: document.getElementById("class-time").value
    });

    saveData("timetable", timetable);

    // Automatically create the attendance subject
    syncSubjectsFromTimetable();

    timetableForm.reset();

    displayTimetable();
    displayAttendance();
});

function displayTimetable() {
    timetableList.innerHTML = "";

    const days = [
        "Monday", "Tuesday", "Wednesday",
        "Thursday", "Friday", "Saturday", "Sunday"
    ];

    if (timetable.length === 0) {
        timetableList.appendChild(
            createElement("p", "Your timetable is empty.", "empty-message")
        );
    }

    days.forEach(function (day) {
        const classes = timetable
            .filter(function (item) {
                return item.day === day;
            })
            .sort(function (a, b) {
                return a.time.localeCompare(b.time);
            });

        if (classes.length === 0) return;

        timetableList.appendChild(createElement("h3", day));

        classes.forEach(function (item) {
            const card = createCard(item.subject, [
                "Time: " + item.time
            ]);

            const actions = createElement("div", "", "item-actions");

            actions.appendChild(createButton(
                "Delete",
                "delete-button",
                function () {
                    timetable.splice(timetable.indexOf(item), 1);

                    saveData("timetable", timetable);

                    displayTimetable();
                    displayAttendance();
                }
            ));

            card.appendChild(actions);
            timetableList.appendChild(card);
        });
    });
}

// =================================
// STUDY PLANNER
// =================================

const plannerForm = document.getElementById("planner-form");
const plannerList = document.getElementById("planner-list");

plannerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    studyTasks.push({
        task: document.getElementById("study-task").value.trim(),
        date: document.getElementById("study-date").value,
        completed: false
    });

    saveData("studyTasks", studyTasks);

    plannerForm.reset();
    displayPlanner();
});

function displayPlanner() {
    plannerList.innerHTML = "";

    if (studyTasks.length === 0) {
        plannerList.appendChild(
            createElement("p", "No study tasks planned.", "empty-message")
        );
    }

    studyTasks.forEach(function (task, index) {
        const card = createCard(task.task, [
            "Date: " + task.date,
            "Status: " + (task.completed ? "Completed" : "Pending")
        ]);

        const actions = createElement("div", "", "item-actions");

        actions.appendChild(createButton(
            task.completed ? "Undo" : "Complete",
            "success-button",
            function () {
                studyTasks[index].completed = !studyTasks[index].completed;

                saveData("studyTasks", studyTasks);
                displayPlanner();
            }
        ));

        actions.appendChild(createButton(
            "Delete",
            "delete-button",
            function () {
                studyTasks.splice(index, 1);

                saveData("studyTasks", studyTasks);
                displayPlanner();
            }
        ));

        card.appendChild(actions);
        plannerList.appendChild(card);
    });
}

// =================================
// DASHBOARD
// =================================

function updateDashboard() {
    const pending = assignments.filter(function (item) {
        return !item.completed;
    }).length;

    const upcoming = quizzes.filter(function (item) {
        return item.date >= todayDate();
    }).length;

    let totalPercentage = 0;
    let subjectCount = 0;

    subjects.forEach(function (subject) {
        const stats = getAttendanceStats(subject.id);

        if (stats.total > 0) {
            totalPercentage += stats.percentage;
            subjectCount++;
        }
    });

    const average = subjectCount === 0
        ? 0
        : totalPercentage / subjectCount;

    const activeProjects = projects.filter(function (item) {
        return !item.completed;
    }).length;

    document.getElementById("pending-count").textContent = pending;
    document.getElementById("quiz-count").textContent = upcoming;

    document.getElementById("average-attendance").textContent =
        average.toFixed(1) + "%";

    document.getElementById("project-count").textContent = activeProjects;

    const deadlineList = document.getElementById("dashboard-deadlines");

    deadlineList.innerHTML = "";

    const upcomingAssignments = assignments
        .filter(function (item) {
            return !item.completed && item.deadline >= todayDate();
        })
        .sort(function (a, b) {
            return a.deadline.localeCompare(b.deadline);
        })
        .slice(0, 5);

    if (upcomingAssignments.length === 0) {
        deadlineList.appendChild(
            createElement("p", "No upcoming assignment deadlines.", "empty-message")
        );
    }

    upcomingAssignments.forEach(function (item) {
        const row = createElement(
            "div",
            item.title + " — " + item.subject + " — " + item.deadline,
            "deadline-item"
        );

        deadlineList.appendChild(row);
    });
}

// =================================
// INITIALIZE APPLICATION
// =================================

// Create attendance subjects from existing timetable
syncSubjectsFromTimetable();

displayAssignments();
displayQuizzes();
displayAttendance();
displayProjects();
displayTimetable();
displayPlanner();
updateDashboard();