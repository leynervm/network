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
    let limitSucursals = undefined;
    let validateMail = undefined;
    let dominio = undefined;
    let help = false;
    for (const arg of argv) {
        if (arg === '--help' || arg === '-h') {
            help = true;
        }
        else if (arg.startsWith('--limitsucursals=')) {
            const raw = arg.slice('--limitsucursals='.length).trim();
            limitSucursals =
                raw === '' || raw.toLowerCase() === 'ilimitado' ? null : Number(raw);
        }
        else if (arg.startsWith('--validatemail=')) {
            const raw = arg.slice('--validatemail='.length).trim();
            validateMail = Number(raw) === 1 ? 1 : 0;
        }
        else if (arg.startsWith('--dominio=')) {
            const raw = arg.slice('--dominio='.length).trim();
            dominio = raw !== '' ? raw : null;
        }
        else {
            positional.push(arg);
        }
    }
    return { positional, limitSucursals, validateMail, dominio, help };
}
function printHelp() {
    console.log('Comando: system:access (npm run system:access)');
    console.log('Gestiona el estado de acceso y restricciones del sistema (Activar, Suspender o Baja).\n');
    console.log('Uso interactivo:');
    console.log('  npm run system:access\n');
    console.log('Uso directo:');
    console.log('  npm run system:access -- <Activar|Suspender|Baja> [--limitsucursals=2] [--validatemail=0|1] [--dominio=ejemplo.com]\n');
    console.log('Estados:');
    console.log('  1 = ACTIVO');
    console.log('  0 = SUSPENDIDO');
    console.log('  2 = DADO DE BAJA');
}
async function promptInteractive(current) {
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
        const currentLimit = current
            ? current.limitsucursals ?? 'Ilimitado'
            : Acceso_1.Acceso.LIMIT_SUCURSALS;
        const rawLimit = (await rl.question(`Límite de sucursales permitidas [Actual: ${currentLimit}] (dejar vacío para mantener o "ilimitado"): `)).trim();
        const limitSucursals = rawLimit === ''
            ? current
                ? current.limitsucursals
                : Acceso_1.Acceso.LIMIT_SUCURSALS
            : rawLimit.toLowerCase() === 'ilimitado'
                ? null
                : Number(rawLimit);
        const defaultMail = current ? (Number(current.validatemail) === 1 ? 's' : 'n') : 'n';
        const rawMail = (await rl.question(`¿Deseas activar la validación de correo electrónico? (s/n) [${defaultMail}]: `))
            .trim()
            .toLowerCase();
        const validateMail = rawMail === ''
            ? current
                ? Number(current.validatemail)
                : 0
            : ['s', 'si', 'sí', '1', 'y', 'yes'].includes(rawMail)
                ? 1
                : 0;
        const currentDomain = current?.dominio || 'Ninguno';
        const rawDomain = (await rl.question(`Dominio permitido (opcional) [Actual: ${currentDomain}]: `)).trim();
        const dominio = rawDomain === '' ? (current ? current.dominio : null) : rawDomain;
        return {
            statusCode: ACTION_MAP[choiceKey],
            limitSucursals: limitSucursals !== null && Number.isFinite(limitSucursals)
                ? limitSucursals
                : null,
            validateMail,
            dominio,
        };
    }
    finally {
        rl.close();
    }
}
async function main() {
    const { positional, limitSucursals: flagLimit, validateMail: flagMail, dominio: flagDomain, help, } = parseFlags(process.argv.slice(2));
    if (help) {
        printHelp();
        return;
    }
    await data_source_1.AppDataSource.initialize();
    try {
        const repo = data_source_1.AppDataSource.getRepository(Acceso_1.Acceso);
        let acceso = await repo.findOne({ where: {}, order: { id: 'ASC' } });
        let statusCode;
        let limitsucursals;
        let validatemail;
        let dominio;
        if (positional.length === 0) {
            const answers = await promptInteractive(acceso);
            statusCode = answers.statusCode;
            limitsucursals = flagLimit !== undefined ? flagLimit : answers.limitSucursals;
            validatemail = flagMail !== undefined ? flagMail : answers.validateMail;
            dominio = flagDomain !== undefined ? flagDomain : answers.dominio;
        }
        else {
            const key = positional[0].trim().toLowerCase();
            if (!(key in ACTION_MAP)) {
                console.error('Acción no válida. Opciones permitidas: Activar, Suspender, Baja.');
                process.exit(1);
            }
            statusCode = ACTION_MAP[key];
            limitsucursals =
                flagLimit !== undefined
                    ? flagLimit
                    : acceso
                        ? acceso.limitsucursals
                        : Acceso_1.Acceso.LIMIT_SUCURSALS;
            validatemail =
                flagMail !== undefined
                    ? flagMail
                    : acceso
                        ? Number(acceso.validatemail)
                        : 0;
            dominio =
                flagDomain !== undefined ? flagDomain : acceso ? acceso.dominio : null;
        }
        if (acceso) {
            acceso.access = statusCode;
            acceso.limitsucursals = limitsucursals;
            acceso.validatemail = validatemail;
            acceso.dominio = dominio;
            acceso = await repo.save(acceso);
        }
        else {
            acceso = await repo.save(repo.create({
                access: statusCode,
                limitsucursals,
                validatemail,
                dominio,
            }));
        }
        const meta = STATUS_META[statusCode] || { label: 'DESCONOCIDO', color: '\x1b[0m' };
        const reset = '\x1b[0m';
        console.log('\nEl acceso al sistema ha sido actualizado exitosamente.');
        console.table([
            { Campo: 'Estado de Acceso', Valor: meta.label },
            {
                Campo: 'Límite de Sucursales',
                Valor: acceso.limitsucursals === null || acceso.limitsucursals === undefined
                    ? 'Ilimitado'
                    : String(acceso.limitsucursals),
            },
            {
                Campo: 'Validación de Correo',
                Valor: Number(acceso.validatemail) === 1 ? 'Activada' : 'Desactivada',
            },
            {
                Campo: 'Dominio Permitido',
                Valor: acceso.dominio || 'Ninguno (Todos)',
            },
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
