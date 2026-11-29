import React from 'react';
import { dataHora } from '../lib/cadastro.js';

/** Bloco “Histórico de revisões” para laudo e parecer. */
export default function Historico({ historico }) {
  if (!historico || !historico.length) return null;
  return (
    <div className="pdf-block">
      <section>
        <h3>Histórico de revisões do registro</h3>
        <table>
          <thead><tr><th style={{ textAlign: 'left', width: '22%' }}>Data e hora</th><th style={{ textAlign: 'left', width: '16%' }}>Tipo</th><th style={{ textAlign: 'left' }}>Observação e campos alterados</th></tr></thead>
          <tbody>
            {historico.map((h, i) => (
              <tr key={i}>
                <td>{dataHora(h.em)}</td>
                <td>{h.tipo}</td>
                <td>{h.obs ? <b>{h.obs}</b> : null}{h.obs && h.campos?.length ? <br /> : null}{h.campos?.length ? <span className="small">{h.campos.join('; ')}</span> : (!h.obs ? '—' : null)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
