function AccessWaveGlyph() {
  return (
    <svg width="20" height="16" viewBox="0 0 20 16" fill="none" aria-hidden="true">
      <path
        d="M2 8h2.2l1.6-4.5L8.2 13l2.6-10 2.3 7.8L15 6.5 16.4 8H18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function AccessStory() {
  return (
    <div className="access-story" aria-hidden="true">
      <div className="access-kicker"><AccessWaveGlyph />Поручения из встреч</div>
      <p className="access-headline">От слов<em>к поручениям</em></p>
      <p className="access-lead">
        Превращайте записи и расшифровки встреч в проверенные задачи с привязкой к цитатам и срокам.
      </p>
      <ol className="access-steps">
        <li>
          <span className="access-step-num">01</span>
          <span className="access-step-copy">
            <strong>Протокол с цитатами</strong>
            <span>Каждое поручение и решение связано с репликой</span>
          </span>
        </li>
        <li>
          <span className="access-step-num">02</span>
          <span className="access-step-copy">
            <strong>Командная доска</strong>
            <span>Исполнители, сроки и статусы без ручного переноса</span>
          </span>
        </li>
        <li>
          <span className="access-step-num">03</span>
          <span className="access-step-copy">
            <strong>Повестка и сводка</strong>
            <span>Контекст готов к следующей встрече команды</span>
          </span>
        </li>
      </ol>
    </div>
  )
}
