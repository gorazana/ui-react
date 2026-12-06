// A workspace home sample for home-layout.spec.ts: the real HomeRail and
// Overview button with static launcher tiles and rail cards.
import { createRoot } from 'react-dom/client'
import { syncI18n } from '../../src/lib/messages'
import en from '../../src/lang/en.json'
import { HomeRail, HomeRailButton, useHomeRail } from '../../src/layouts/shell/HomeRail'

syncI18n({
  locale: 'en', timeZone: 'UTC', dateFormat: 'medium', numberFormat: 'en', weekStart: 1, locales: ['en'],
  messages: Object.fromEntries(Object.entries(en).map(([key, text]) => [`core.${key}`, text])),
})

const cards = [
  { name: 'Overview', rows: [['Members', '42 active'], ['Open tasks', '7 due this week']] },
  { name: 'Updates', rows: [['New message', 'From Nora · 2h ago']] },
  { name: 'Recent visits', rows: [['Access', 'Organisation · Sun, Dec 6, 2026'], ['Organisations', 'Platform · Sun, Dec 6, 2026']] },
]

function Home() {
  const rail = useHomeRail()
  return (
    <div className="ui-ws-home">
      <section className="ui-ws-launcher" aria-labelledby="home-title">
        <header className="ui-ws-home-head">
          <span className="ui-ws-home-mark" aria-hidden="true" />
          <div className="ui-ws-home-title"><h1 id="home-title">Acme Organisation</h1><p>Your workspace</p></div>
          <div className="ui-ws-home-actions"><HomeRailButton rail={rail} unread={1} /></div>
        </header>
        <ul className="ui-ws-grid">
          {Array.from({ length: 12 }, (_, index) => <li key={index}><a className="ui-tile" href="#"><span className="ui-tile-art" /><span className="ui-tile-label">App {index + 1}</span></a></li>)}
        </ul>
      </section>
      <HomeRail rail={rail} label="Workspace summary">
        {cards.map(card => (
          <section key={card.name} className="ui-ws-card" aria-label={card.name}>
            <header className="ui-ws-card-head"><h2>{card.name}</h2></header>
            {card.rows.map(([title, meta]) => (
              <a key={title} className="ui-ws-row" href="#"><span className="ui-ws-row-art" /><span className="ui-ws-row-text"><span className="ui-ws-row-title">{title}</span><span className="ui-ws-row-meta">{meta}</span></span></a>
            ))}
          </section>
        ))}
      </HomeRail>
    </div>
  )
}

createRoot(document.getElementById('workspace-home')!).render(<Home />)
