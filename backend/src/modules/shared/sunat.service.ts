import axios from 'axios';
import { AppDataSource } from '../../config/data-source';
import { Client } from '../../database/entities/Client';
import { env } from '../../config/env';

export async function getClienteByDocument(document: string): Promise<{
  success: boolean;
  name?: string;
  client_id?: number;
  mensaje?: string;
}> {
  const cleanDoc = document.trim();
  const docLen = cleanDoc.length;
  const clientRepo = AppDataSource.getRepository(Client);

  try {
    let cliente = await clientRepo.findOne({ where: { document: cleanDoc } });
    if (cliente) {
      return {
        success: true,
        name: cliente.name,
        client_id: Number(cliente.id),
      };
    }

    const urlConsulta = docLen === 8 ? env.services.apiSunatUrlDni : env.services.apiSunatUrlRuc;
    const urlReferer =
      docLen === 8 ? 'https://apis.net.pe/consulta-dni-api' : 'http://apis.net.pe/api-ruc';

    const response = await axios.get(`${urlConsulta}${cleanDoc}`, {
      headers: {
        Referer: urlReferer,
        Authorization: `Bearer ${env.services.apiSunatToken}`,
      },
      timeout: 3000,
    });

    const data = response.data;
    const name =
      docLen === 8
        ? `${data.nombres} ${data.apellidoPaterno} ${data.apellidoMaterno}`.trim()
        : data.razonSocial;

    if (!name) {
      return {
        success: false,
        mensaje: 'No se encontró información para el documento ingresado.',
      };
    }

    cliente = await clientRepo.save(
      clientRepo.create({
        document: cleanDoc,
        name,
        direccion: data.direccion || null,
      })
    );

    return {
      success: true,
      name: cliente.name,
      client_id: Number(cliente.id),
    };
  } catch (err: unknown) {
    let mensaje = err instanceof Error ? err.message : 'Error al consultar documento.';
    if (axios.isAxiosError(err) && (err.code === 'ECONNABORTED' || mensaje.includes('timeout'))) {
      mensaje =
        'Tiempo de espera agotado al consultar servicio externo (3s). Intente nuevamente o verifique su conexión.';
    }
    return {
      success: false,
      mensaje,
    };
  }
}
