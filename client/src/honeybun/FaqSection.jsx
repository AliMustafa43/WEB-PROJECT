import React, { useState } from 'react';
import { FAQS } from './data.js';
import { DoodleButton, StickerBadge } from './Shapes.jsx';
import { Reveal } from './Motion.jsx';

/**
 * Visible, answer-first FAQ Accordion using the native Brew House hairline styles.
 * Keeps every answer mounted in the DOM (via CSS grid-template-rows) so search engines,
 * AI answer engines, and assistive tech can always index every answer verbatim,
 * matching the emitted FAQPage JSON-LD 1:1.
 */
export function FaqSection({
  heading = 'Quick answers before you visit',
  lead = 'Straight answers on location, opening hours, NFC & QR table ordering, Raast & Card PRA GST rates, Free 5G Wi-Fi, and oat/almond milk.',
  showCta = true,
}) {
  const [openId, setOpenId] = useState(FAQS[0]?.id || null);

  return (
    <section className="hb-band hb-band-vanilla hb-section hb-faq-section" aria-labelledby="hb-faq-heading">
      <div className="hb-container hb-faq-split">
        <Reveal variant="text" className="hb-faq-intro">
          <h2 id="hb-faq-heading" className="hb-h2">{heading}</h2>
          <p className="hb-lead hb-muted" style={{ marginTop: 14 }}>
            {lead}
          </p>
          {showCta && (
            <div style={{ marginTop: 22, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <DoodleButton shape="ticket" tone="cherry" compact to="/menu">
                View full menu →
              </DoodleButton>
              <DoodleButton shape="cloud" tone="vanilla" compact to="/reserve">
                Reserve a seat
              </DoodleButton>
            </div>
          )}
          <div className="hb-faq-sticker" style={{ marginTop: 26 }}>
            <StickerBadge shape="burst" tone="pistachio" size="sm">
              <span>No app</span>
              <span>needed</span>
            </StickerBadge>
          </div>
        </Reveal>

        <div className="hb-hairline-faq" role="list">
          {FAQS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `hb-faq-panel-${item.id}`;
            const triggerId = `hb-faq-trigger-${item.id}`;
            return (
              <article className="hb-hairline-faq-item" key={item.id} role="listitem">
                <h3 style={{ margin: 0 }}>
                  <button
                    id={triggerId}
                    type="button"
                    className="hb-hairline-trigger"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                  >
                    <span>{item.question}</span>
                    <span
                      className="hb-hairline-plus"
                      aria-hidden="true"
                      style={{
                        transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                        transition: 'transform 0.25s ease',
                      }}
                    >
                      +
                    </span>
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  className={`hb-acc-collapse ${isOpen ? 'is-open' : ''}`}
                >
                  <div className="hb-hairline-answer">
                    <p>{item.answer}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
