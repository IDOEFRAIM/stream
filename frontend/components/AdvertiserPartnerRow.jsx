'use client';

import PartnerTagControl from './PartnerTagControl';
import { setAdvertiserTagAction } from '../app/admin/ads/actions';

function formatXOF(centimes) {
  return `${Math.round((centimes || 0) / 100).toLocaleString('fr-FR')} XOF`;
}

export default function AdvertiserPartnerRow({ advertiser }) {
  return (
    <tr className="border-b border-white/5">
      <td className="py-3 pr-4">
        <p className="text-sm font-medium">{advertiser.name}</p>
        <p className="text-xs text-neutral-500">{advertiser.email}</p>
      </td>
      <td className="py-3 pr-4 text-xs tabular-nums">
        {advertiser.campaignCount} campagne(s) · {advertiser.activeCount} active(s)
      </td>
      <td className="py-3 pr-4 text-xs tabular-nums">
        {advertiser.totalImpressions} vues · {advertiser.totalClicks} clics
      </td>
      <td className="py-3 pr-4 text-xs">{formatXOF(advertiser.totalBudget)}</td>
      <td className="py-3">
        {advertiser.advertiserId ? (
          <PartnerTagControl
            currentTag={advertiser.tag}
            onSetTag={(tag, reason) => setAdvertiserTagAction(advertiser.advertiserId, tag, reason)}
          />
        ) : (
          <span className="text-[11px] text-neutral-600">—</span>
        )}
      </td>
    </tr>
  );
}
