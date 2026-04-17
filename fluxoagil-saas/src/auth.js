import { auth, provider, signInWithPopup, signOut, onAuthStateChanged, db } from '../firebase-config.js';
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

// Handle Login
const loginBtn = document.getElementById('google-login-btn');
const errorMsg = document.getElementById('error-message');

if (loginBtn) {
    loginBtn.addEventListener('click', async () => {
        try {
            const result = await signInWithPopup(auth, provider);
            const user = result.user;

            // Verifique se o usuário já existe no Firestore
            const userRef = doc(db, 'users', user.uid);
            const userSnap = await getDoc(userRef);

            if (!userSnap.exists()) {
                // Cadastro inicial básico
                await setDoc(userRef, {
                    id: user.uid,
                    name: user.displayName,
                    email: user.email,
                    role: 'medico', // default role
                    specialties: [], // preencher depois
                    maxConsecutiveHours: 24
                });
            }

            window.location.href = '/index.html'; // Redireciona para o dashboard
        } catch (error) {
            console.error("Erro no login:", error);
            if (errorMsg) {
                errorMsg.textContent = "Erro ao fazer login. Tente novamente.";
                errorMsg.classList.remove('hidden');
            }
        }
    });
}

// Lógica para Dashboard (Logout e Redirecionamento)
const logoutBtn = document.getElementById('logout-btn');

if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        try {
            await signOut(auth);
            window.location.href = '/login.html';
        } catch (error) {
            console.error("Erro ao fazer logout:", error);
        }
    });
}

// Proteger rotas que exigem login
onAuthStateChanged(auth, (user) => {
    const isLoginPage = window.location.pathname.includes('login.html');

    if (user) {
        if (isLoginPage) {
            // Se já está logado, não precisa ficar na página de login
            window.location.href = '/index.html';
        }
    } else {
        if (!isLoginPage) {
            // Se não está logado e tentou acessar área restrita
            window.location.href = '/login.html';
        }
    }
});
