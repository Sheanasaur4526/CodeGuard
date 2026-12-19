import { auth, db, authReady } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
    collection,
    query,
    where,
    getDocs,
    addDoc,
    serverTimestamp,
    doc,
    setDoc,
    getDoc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

console.log("CODEGUARD auth loaded");


// =======================
// TEACHER LOGIN / REGISTER
// =======================
window.loginTeacher = async function () {

    const email = document.getElementById("teacherEmail")?.value.trim();
    const password = document.getElementById("teacherPassword")?.value.trim();
    const name = document.getElementById("teacherName")?.value.trim();

    if (!email || !password) {
        alert("Please enter email and password.");
        return;
    }

    try {

        let userCredential;

        // =========================
        // TRY LOGIN FIRST
        // =========================
        try {
            await authReady;
            userCredential = await signInWithEmailAndPassword(auth, email, password);
            console.log("Teacher logged in");
        } catch (err) {

            // If user not found → register instead
            if (err.code === "auth/user-not-found") {
                userCredential = await createUserWithEmailAndPassword(auth, email, password);
                console.log("Teacher registered");
            } else {
                throw err;
            }
        }

        const uid = userCredential.user.uid;

        // =========================
        // CHECK / CREATE PROFILE
        // =========================
        const teacherRef = doc(db, "teachers", uid);
        const teacherSnap = await getDoc(teacherRef);

        if (!teacherSnap.exists()) {
            await setDoc(teacherRef, {
                uid,
                email,
                name: name || "",
                role: "teacher",
                createdAt: serverTimestamp()
            });
        }

        sessionStorage.setItem("teacherId", uid);

        alert("Success!");
        window.location.href = "Teacher.html";

    } catch (error) {
        console.error("Teacher auth error:", error);
        alert(error.message);
    }
};


// =======================
// STUDENT JOIN ROOM
// =======================
document.addEventListener("DOMContentLoaded", () => {

    const joinBtn = document.getElementById("joinBtn");
    if (!joinBtn) return;

    joinBtn.addEventListener("click", async () => {

        const username = document.getElementById("username")?.value.trim();
        const roomCode = document.getElementById("roomCode")?.value.trim();

        if (!username || !roomCode) {
            alert("Please enter username and activity code");
            return;
        }

        try {

            // =========================
            // FIND ROOM
            // =========================
            const q = query(
                collection(db, "rooms"),
                where("roomCode", "==", roomCode)
            );

            const snapshot = await getDocs(q);

            if (snapshot.empty) {
                alert("Activity does not exist!");
                return;
            }

            const roomDoc = snapshot.docs[0];
            const roomId = roomDoc.id;

            // =========================
            // ADD STUDENT
            // =========================
            await addDoc(
                collection(db, "rooms", roomId, "students"),
                {
                    name: username,
                    roomCode,
                    joinedAt: serverTimestamp()
                }
            );

            // =========================
            // SESSION
            // =========================
            sessionStorage.setItem("username", username);
            sessionStorage.setItem("roomCode", roomCode);
            sessionStorage.setItem("roomDocId", roomId);

            window.location.href = "Student.html";

        } catch (error) {
            console.error("Student join error:", error);
            alert("Error joining activity.");
        }
    });
});

// Old versions kept the login in localStorage, which survives closing the
// tab. Remove anything left over so those sessions end too.
["teacherId", "username", "roomCode", "roomDocId"].forEach((key) => {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
});
