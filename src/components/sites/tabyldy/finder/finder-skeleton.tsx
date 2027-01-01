/** Four empty questions while the answers from the address are read. */
export function FinderSkeleton() {
  return (
    <div aria-busy="true">
      <div className="wrap">
        <div className="pod-fields" style={{ "--n": 4 } as React.CSSProperties}>
          {["Повод", "Кому", "Увлечение", "Бюджет"].map((question) => (
            <div key={question} className="pod-field">
              <div className="pod-open">
                <span className="micro">{question}</span>
                <span className="pod-value">&nbsp;</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="min-h-[60vh]" />
    </div>
  );
}
