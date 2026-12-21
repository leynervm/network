import dayjs from 'dayjs';
import 'dayjs/locale/es';
import { Network } from '../../database/entities/Network';

dayjs.locale('es');

export function formatDate(date: Date | string, format = 'DD MMMM YYYY'): string {
  return dayjs(date).locale('es').format(format);
}

export function validarFibra(type: string): boolean {
  return type === Network.TV || type === Network.FIBRA || type === Network.FIBRA_TV;
}

export function amountDays(startDate: Date | string, _endDate: Date | string, amount: number): number {
  const fechaAlta = dayjs(startDate);
  const ultimoDiaDelMes = dayjs(startDate).endOf('month');
  const diasTranscurridos = ultimoDiaDelMes.diff(fechaAlta, 'day');
  const precioDiario = amount / ultimoDiaDelMes.date();
  return diasTranscurridos * precioDiario;
}
