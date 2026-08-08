'use client';

import { useState } from 'react';
import PartnerTagControl from './PartnerTagControl';
import ProducerRevenueModal from './ProducerRevenueModal';
import { setProducerTagAction } from '../app/admin/partners/actions';

export default function ProducerPartnerRow({ producer }) {
  const [showRevenue, setShowRevenue] = useState(false);

  return (
    <>
      <tr className="border-b border-white/5">
        <td className="py-3 pr-4">
          <p className="text-sm font-medium">{producer.fullName}</p>
          <p className="text-xs text-neutral-500">{producer.companyName || producer.email}</p>
        </td>
        <td className="py-3 pr-4 text-xs tabular-nums">
          {producer.videoCount} vidéo(s) · {producer.totalViews} vues
        </td>
        <td className="py-3 pr-4 text-xs">{producer.revenueSharePercent}%</td>
        <td className="py-3 pr-4">
          <PartnerTagControl
            currentTag={producer.tag}
            onSetTag={(tag, reason) => setProducerTagAction(producer._id, tag, reason)}
          />
        </td>
        <td className="py-3">
          <button
            onClick={() => setShowRevenue(true)}
            className="text-xs bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded"
          >
            Reversement
          </button>
        </td>
      </tr>
      {showRevenue && <ProducerRevenueModal producer={producer} onClose={() => setShowRevenue(false)} />}
    </>
  );
}
