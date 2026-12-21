"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const promises_1 = __importDefault(require("readline/promises"));
const process_1 = require("process");
const data_source_1 = require("../config/data-source");
const Acceso_1 = require("../database/entities/Acceso");
const STATUS_META = {
    [Acceso_1.Acceso.ACTIVO]: { label: 'ACTIVO', color: '\x1b[32m' },
    [Acceso_1.Acceso.SUSPENDIDO]: { label: 'SUSPENDIDO', color: '\x1b[33m' },
    [Acceso_1.Acceso.BAJA]: { label: 'DADO DE BAJA', color: '\x1b[31m' },
};
const ACTION_MAP = {
    activar: Acceso_1.Acceso.ACTIVO,
    activo: Acceso_1.Acceso.ACTIVO,
    '1': Acceso_1.Acceso.ACTIVO,
    suspender: Acceso_1.Acceso.SUSPENDIDO,
    suspendido: Acceso_1.Acceso.SUSPENDIDO,
    '2': Acceso_1.Acceso.SUSPENDIDO,
    baja: Acceso_1.Acceso.BAJA,
    'dar de baja': Acceso_1.Acceso.BAJA,
    '3': Acceso_1.Acceso.BAJA,
};
function parseFlags(argv) {
    const positional = [];
    let description = null;
    let userId = null;
    let help = false;
    for (const arg of argv) {
        if (arg === '--help' || arg === '-h') {
            help = true;
        }
        else if (arg.startsWith('--description=')) {
            description = arg.slice('--description='.length).trim() || null;
        }
        else if (arg.startsWith('--user=')) {
            const val = Number(arg.slice('--user='.length).trim());
            userId = Number.isFinite(val) && val > 0 ? val : null;
        }
        else {
            positional.push(arg);
        }
    }
    return { positional, description, userId, help };
}
function printHelp() {
    console.log('Comando: system:access (npm run system:access)');
    console.log('Gestiona el estado de acceso y restricciones del sistema (Activar, Suspender o Baja).\n');
    console.log('Uso interactivo:');
    console.log('  npm run system:access\n');
    console.log('Uso directo:');
    console.log('  npm run system:access -- <Activar|Suspender|Baja> [--description="Motivo"] [--user=1]');
    console.log('  npm run system:access -- <Activar|Suspender|Baja> "Motivo" [user_id]\n');
    console.log('Estados:');
    console.log('  1 = ACTIVO');
    console.log('  0 = SUSPENDIDO');
    console.log('  2 = DADO DE BAJA');
}
async function promptInteractive() {
    const rl = promises_1.default.createInterface({ input: process_1.stdin, output: process_1.stdout });
    try {
        console.log('\n¿Qué acción deseas registrar en el sistema?');
        console.log('  [1] Activar (por defecto)');
        console.log('  [2] Suspender');
        console.log('  [3] Dar de Baja');
        const rawChoice = (await rl.question('Selecciona una opción [1]: ')).trim().toLowerCase();
        const choiceKey = rawChoice === '' ? '1' : rawChoice;
        if (!(choiceKey in ACTION_MAP)) {
            throw new Error('Opción no válida. Use Activar (1), Suspender (2) o Dar de Baja (3).');
        }
        const rawDesc = (await rl.question('Ingresa una descripción del evento (opcional): ')).trim();
        const rawUser = (await rl.question('Ingresa el ID del usuario que ejecuta la acción (dejar vacío si no aplica): ')).trim();
        const parsedUser = rawUser ? Number(rawUser) : null;
        return {
            statusCode: ACTION_MAP[choiceKey],
            description: rawDesc || null,
            userId: parsedUser && Number.isFinite(parsedUser) && parsedUser > 0 ? parsedUser : null,
        };
    }
    finally {
        rl.close();
    }
}
async function main() {
    const { positional, description: flagDesc, userId: flagUser, help } = parseFlags(process.argv.slice(2));
    if (help) {
        printHelp();
        return;
    }
    let statusCode;
    let description = flagDesc;
    let userId = flagUser;
    if (positional.length === 0) {
        const answers = await promptInteractive();
        statusCode = answers.statusCode;
        description = description ?? answers.description;
        userId = userId ?? answers.userId;
    }
    else {
        const key = positional[0].trim().toLowerCase();
        if (!(key in ACTION_MAP)) {
            console.error('Acción no válida. Opciones permitidas: Activar, Suspender, Baja.');
            process.exit(1);
        }
        statusCode = ACTION_MAP[key];
        if (description === null && positional[1]) {
            description = positional[1].trim() || null;
        }
        if (userId === null && positional[2]) {
            const val = Number(positional[2].trim());
            userId = Number.isFinite(val) && val > 0 ? val : null;
        }
    }
    await data_source_1.AppDataSource.initialize();
    try {
        const repo = data_source_1.AppDataSource.getRepository(Acceso_1.Acceso);
        const saved = await repo.save(repo.create({
            status: statusCode,
            description,
            date: new Date(),
            user_id: userId,
        }));
        const meta = STATUS_META[statusCode] || { label: 'DESCONOCIDO', color: '\x1b[0m' };
        const reset = '\x1b[0m';
        console.log('\nEl acceso al sistema ha sido actualizado exitosamente.');
        console.table([
            { Campo: 'Estado de Acceso', Valor: meta.label },
            { Campo: 'Código de Estado', Valor: String(statusCode) },
            { Campo: 'Descripción', Valor: saved.description || 'Ninguna' },
            { Campo: 'Usuario ID', Valor: saved.user_id ? String(saved.user_id) : 'Sistema / CLI' },
            { Campo: 'Fecha', Valor: saved.date.toISOString() },
        ]);
        console.log(`${meta.color}Estado actual: ${meta.label}${reset}`);
    }
    finally {
        await data_source_1.AppDataSource.destroy();
    }
}
main().catch((err) => {
    console.error('[system:access] Error:', err?.message || err);
    process.exit(1);
});
