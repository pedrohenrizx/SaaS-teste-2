import { auth, onAuthStateChanged } from '../firebase-config.js';

// Substituir pela sua Public Key do Stripe real
const stripe = Stripe('pk_test_TYooMQauvdEDq54NiTphI7jx');
const checkoutBtn = document.getElementById('checkout-btn');

let currentUser = null;

onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUser = user;
    } else {
        window.location.href = '/login.html';
    }
});

if (checkoutBtn) {
    checkoutBtn.addEventListener('click', async () => {
        if (!currentUser) return;

        checkoutBtn.textContent = 'Processando...';
        checkoutBtn.disabled = true;

        try {
            // Em produção, isso chamaria uma Cloud Function para criar a Checkout Session
            // a Cloud Function faria: stripe.checkout.sessions.create({ ... })
            // e retornaria o sessionId para o frontend

            // Exemplo fictício de chamada a Cloud Function
            /*
            const response = await fetch('https://us-central1-YOUR-PROJECT.cloudfunctions.net/createCheckoutSession', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ uid: currentUser.uid })
            });
            const session = await response.json();

            // Redireciona para o Stripe Checkout
            await stripe.redirectToCheckout({ sessionId: session.id });
            */

            // Simulação local:
            alert("Em produção, este botão chamaria uma Cloud Function que cria uma Stripe Checkout Session via API secreta e redireciona o usuário para o Stripe. Após o pagamento, um Webhook do Stripe atualiza o plano do hospital no Firestore.");

            checkoutBtn.textContent = 'Assinar e Configurar Faturamento';
            checkoutBtn.disabled = false;

        } catch (error) {
            console.error('Erro no checkout:', error);
            checkoutBtn.textContent = 'Erro. Tente novamente.';
            checkoutBtn.disabled = false;
        }
    });
}
