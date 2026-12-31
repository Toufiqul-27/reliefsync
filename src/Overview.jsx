import { ArrowRight, Handshake } from "lucide-react";
import { categories, metrics, units } from "./data";
import { coverage, partners } from "./operations";

export function ImpactTable({data, plan}) {
  return <div className="scroll"><table className="impact-table" aria-label="Current and projected demand fulfillment">
    <thead><tr>{["Resource","Available inventory","Current shortage","Projected shortage","Demand covered"].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
    <tbody>{categories.map(type=>{
      const rows=data.needs.filter(r=>r.type===type);
      const before=metrics(rows);
      const after=metrics(rows.map(r=>({...r,allocated:plan.recommendations[r.id]})));
      const inventory=data.inventory.filter(r=>r.type===type).reduce((n,r)=>n+r.qty,0);
      return <tr key={type}><th scope="row">{type}</th><td>{inventory} {units[type]}</td><td>{before.unmet} {units[type]}</td><td>{after.unmet} {units[type]}</td><td>
        {before.coverage===null ? "No recorded demand" : <><b>{before.coverage}% → {after.coverage}%</b><progress aria-label={type+" projected demand coverage"} value={after.coverage} max="100"/></>}
      </td></tr>;
    })}</tbody></table></div>;
}

export default function Overview({data,plan}) {
  const proposed=partners(plan);
  const match=proposed[0];
  const short=data.needs.filter(r=>r.qty>r.allocated);
  return <>
    <section className="response-brief">
      <div><small>SYLHET &amp; SUNAMGANJ · SYNTHETIC RESPONSE AREA</small>
        <h2>Connect relief supplies with villages cut off by floods.</h2>
        <p>Find unmet needs, then pair an NGO with available stock with a partner that can reach the village.</p>
        <a className="cta" href="#disaster-map">Explore disaster map <ArrowRight size={17}/></a>
      </div>
      <div className="partner-brief"><Handshake aria-hidden="true"/><h3>SDG 17.17 · Cross-organization partnerships</h3>
        {match ? <><p><b>{match.source}</b> supplies {match.quantity} {units[match.type]} of {match.type.toLowerCase()}.</p><p><b>{match.partner}</b> provides proposed transport to {match.village}.</p></> : <p>Complementary stock and transport are needed to propose a joint mission.</p>}
      </div>
    </section>
    <div className="metrics overview-metrics">{[
      ["Villages with shortages",new Set(short.map(r=>r.owner)).size],
      ["Critical needs",short.filter(r=>coverage(r)==="Critical shortage").length],
      ["Participating organizations",data.organizations.length],
      ["Proposed joint shipments",proposed.length],
    ].map(([label,n])=><article key={label}><small>{label}</small><strong>{n}</strong></article>)}</div>
    <section><div className="sectionhead"><h2>Supply and demand</h2><em>Current → projected</em></div>
      <ImpactTable data={data} plan={plan}/><p className="note">Coverage measures how much recorded demand the allocation would fulfill. Delivery requires field confirmation.</p>
    </section>
  </>;
}
