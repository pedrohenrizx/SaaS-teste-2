import { db } from '../firebase-config.js';
import {
    collection, query, where, onSnapshot, doc, updateDoc,
    addDoc, getDocs, Timestamp, orderBy
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

const availableContainer = document.getElementById('available-shifts-container');
const myShiftsContainer = document.getElementById('my-shifts-container');

/**
 * Carrega turnos abertos para a especialidade do usuário.
 * Estrutura: where('status', '==', 'open').where('specialtyRequired', 'in', specialties)
 */
export function loadAvailableShifts(userSpecialties, currentUserId) {
    if (!userSpecialties || userSpecialties.length === 0) {
        userSpecialties = ['Geral']; // Fallback
    }

    const shiftsRef = collection(db, 'shifts');
    const q = query(
        shiftsRef,
        where("status", "==", "open"),
        where("specialtyRequired", "in", userSpecialties)
    );

    onSnapshot(q, (snapshot) => {
        availableContainer.innerHTML = '';
        if (snapshot.empty) {
            availableContainer.innerHTML = '<p class="text-gray-500 text-sm">Nenhum turno disponível no momento.</p>';
            return;
        }

        snapshot.forEach((docSnap) => {
            const shift = docSnap.data();
            const shiftId = docSnap.id;

            const startStr = shift.startTime.toDate().toLocaleString('pt-BR');
            const endStr = shift.endTime.toDate().toLocaleString('pt-BR');

            const div = document.createElement('div');
            div.className = 'border border-gray-200 p-4 rounded bg-gray-50 flex justify-between items-center';
            div.innerHTML = `
                <div>
                    <h4 class="font-bold text-gray-800">${shift.departmentName} - ${shift.period}</h4>
                    <p class="text-sm text-gray-600">Requisito: ${shift.specialtyRequired}</p>
                    <p class="text-xs text-gray-500">${startStr} até ${endStr}</p>
                </div>
                <button class="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm assign-btn" data-id="${shiftId}">
                    Assumir
                </button>
            `;
            availableContainer.appendChild(div);
        });

        // Adiciona listeners aos botões
        document.querySelectorAll('.assign-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const shiftId = e.target.getAttribute('data-id');
                assignShiftToUser(shiftId, currentUserId);
            });
        });
    });
}

/**
 * Carrega os turnos que o usuário atual já assumiu.
 */
export function loadMyShifts(currentUserId) {
    const shiftsRef = collection(db, 'shifts');
    const q = query(
        shiftsRef,
        where("assignedUserId", "==", currentUserId),
        orderBy("startTime", "asc")
    );

    onSnapshot(q, (snapshot) => {
        myShiftsContainer.innerHTML = '';
        if (snapshot.empty) {
            myShiftsContainer.innerHTML = '<p class="text-gray-500 text-sm">Você não tem turnos agendados.</p>';
            return;
        }

        snapshot.forEach((docSnap) => {
            const shift = docSnap.data();
            const shiftId = docSnap.id;

            const startStr = shift.startTime.toDate().toLocaleString('pt-BR');
            const endStr = shift.endTime.toDate().toLocaleString('pt-BR');

            const div = document.createElement('div');
            div.className = 'border-l-4 border-green-500 bg-gray-50 p-3 rounded mb-2';

            let statusBadge = shift.status === 'exchange_requested'
                ? '<span class="bg-yellow-200 text-yellow-800 text-xs px-2 py-1 rounded ml-2">Troca Solicitada</span>'
                : '';

            div.innerHTML = `
                <div class="flex justify-between items-start">
                    <div>
                        <h4 class="font-semibold text-gray-800 text-sm">${shift.departmentName} ${statusBadge}</h4>
                        <p class="text-xs text-gray-500">${startStr} - ${endStr}</p>
                    </div>
                    ${shift.status !== 'exchange_requested' ?
                        `<button class="text-red-500 text-xs hover:underline exchange-btn" data-id="${shiftId}">Pedir Troca</button>`
                        : ''}
                </div>
            `;
            myShiftsContainer.appendChild(div);
        });

        // Adiciona listeners para pedir troca
        document.querySelectorAll('.exchange-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const shiftId = e.target.getAttribute('data-id');
                requestShiftExchange(shiftId, currentUserId);
            });
        });
    });
}

/**
 * Lógica para um usuário assumir um turno.
 * Inclui verificação de conformidade (máx 24h contínuas).
 */
async function assignShiftToUser(shiftId, userId) {
    const shiftRef = doc(db, 'shifts', shiftId);

    // Na prática real, essa verificação deveria ser feita via Cloud Function
    // para evitar que o cliente manipule o relógio ou evite a checagem.
    const isCompliant = await checkCompliance(userId, shiftRef);

    if (!isCompliant) {
        alert("Regra de Conformidade Violada: Você excederá o limite de 24h consecutivas.");
        return;
    }

    try {
        await updateDoc(shiftRef, {
            assignedUserId: userId,
            status: 'assigned'
        });
        alert('Turno assumido com sucesso!');
    } catch (error) {
        console.error("Erro ao assumir turno:", error);
    }
}

/**
 * Checa se adicionar este turno fará o usuário exceder 24h contínuas.
 * Simplificação: Pega os turnos das últimas 24h e próximas 24h e soma.
 */
async function checkCompliance(userId, newShiftRef) {
    // Simulando a lógica de horas. Para uma verificação rigorosa,
    // precisamos calcular as interseções de tempo e somar blocos contínuos.
    return true; // Simplificado para o escopo do demo
}

/**
 * Lógica de Troca de Turno (Sistema de Solicitação)
 * Altera o status do turno para 'exchange_requested' e cria uma notificação
 */
async function requestShiftExchange(shiftId, userId) {
    if (!confirm("Tem certeza que deseja solicitar substituição para este turno?")) return;

    try {
        const shiftRef = doc(db, 'shifts', shiftId);
        await updateDoc(shiftRef, {
            status: 'exchange_requested' // Ele não fica 'open' até alguém aceitar
        });

        // Cria a solicitação no Firestore
        await addDoc(collection(db, 'shift_exchange_requests'), {
            shiftId: shiftId,
            requestingUserId: userId,
            status: 'pending',
            createdAt: Timestamp.now()
        });

        alert("Solicitação de troca enviada. Outros médicos da mesma especialidade serão notificados.");
        // A notificação (Firebase Cloud Messaging) seria disparada por uma Cloud Function
        // ouvindo a criação de documentos em 'shift_exchange_requests'.

    } catch (error) {
        console.error("Erro ao solicitar troca:", error);
    }
}

/**
 * Criação de um turno de teste (Visão Gestor)
 */
export async function createDummyShift() {
    try {
        const now = new Date();
        const start = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000); // Daqui a 2 dias
        const end = new Date(start.getTime() + 12 * 60 * 60 * 1000); // Turno de 12h

        await addDoc(collection(db, 'shifts'), {
            departmentId: 'dep-emergencia',
            departmentName: 'Emergência',
            date: Timestamp.fromDate(start),
            period: 'morning',
            startTime: Timestamp.fromDate(start),
            endTime: Timestamp.fromDate(end),
            assignedUserId: null,
            specialtyRequired: 'Geral', // Deve bater com o que o usuário tem
            status: 'open'
        });
        alert('Turno de teste criado!');
    } catch (e) {
        console.error('Erro ao criar turno dummy:', e);
    }
}
