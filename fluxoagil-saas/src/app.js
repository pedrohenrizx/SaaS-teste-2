import { auth, db, onAuthStateChanged } from '../firebase-config.js';
import { loadAvailableShifts, loadMyShifts, createDummyShift } from './firestore.js';
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

const greetingEl = document.getElementById('user-greeting');
const createShiftBtn = document.getElementById('create-shift-btn');

let currentUserData = null;

onAuthStateChanged(auth, async (user) => {
    if (user) {
        // Carrega dados extras do usuário
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
            currentUserData = userSnap.data();
            greetingEl.textContent = `Olá, ${currentUserData.name} (${currentUserData.role})`;

            if (currentUserData.role === 'gestor') {
                createShiftBtn.classList.remove('hidden');
                createShiftBtn.addEventListener('click', () => {
                    createDummyShift();
                });
            }

            // Garante que o array de especialidades existe
            const specialties = currentUserData.specialties || ['Geral'];

            // Inicia os listeners
            loadAvailableShifts(specialties, user.uid);
            loadMyShifts(user.uid);
        }
    }
});

export { currentUserData };
