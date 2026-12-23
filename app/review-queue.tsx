import type { Intake } from './use-test-case';
import { DAILY_DOMAINS } from '@/lib/daily-report.mjs';
import { Button } from '@/components/ui/button';

type CheckIn = Intake['sessions'][number] & {
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  reviewedAt?: string;
  reviews?: { status: string; at: string; by: string }[];
};

function priority(s: CheckIn) {
  if (s.status === 'Needs review') return 0;
  if (s.status === 'Reviewed — hold for reassessment') return 1;
  return s.status.startsWith('Reviewed') ? 3 : 2;
}

function details(s: CheckIn) {
  const answers: Record<string, string> = s.dailyReport ?? {};
  return DAILY_DOMAINS.flatMap(([key, title]) =>
    answers[key] && answers[key] !== 'Not reported'
      ? [title + ' — ' + answers[key]]
      : [],
  );
}

export default function ReviewQueue({
  record,
  busy,
  command,
}: {
  record: Intake;
  busy: boolean;
  command: (
    action: string,
    payload?: Record<string, unknown>,
  ) => Promise<boolean>;
}) {
  const queue: CheckIn[] = [...record.sessions].sort(
    (a, b) =>
      priority(a) - priority(b) || b.receivedAt.localeCompare(a.receivedAt),
  );
  if (!queue.length)
    return <p>No check-ins yet. Start with the approved patient plan.</p>;
  const concerns = queue.filter((s) => priority(s) === 0).length;
  const holds = queue.filter((s) => priority(s) === 1).length;
  const waiting = queue.filter((s) => priority(s) === 2).length;
  return (
    <>
      <output>
        <b>
          Open concerns {concerns} · Unacknowledged{' '}
          {queue.filter((s) => priority(s) === 0 && !s.acknowledgedAt).length} ·
          On hold {holds} · Routine reviews {waiting}
        </b>
      </output>
      {holds + concerns > 0 && (
        <p className="care-alert">
          Practice paused. Review each concern or hold before resuming. Alerts
          appear only in this workspace.
        </p>
      )}
      {queue.map((s) => {
        const answers = details(s);
        const report =
          s.actor + ' · ' + new Date(s.receivedAt).toLocaleString();
        const events =
          s.reviews ??
          (s.reviewedAt ? [{ status: s.status, at: s.reviewedAt }] : []);
        return (
          <article
            key={s.id}
            aria-label={report}
            className="care-import-preview"
          >
            <h4>
              {s.status} · {new Date(s.receivedAt).toLocaleString()}
            </h4>
            {s.acknowledgedAt ? (
              <p>
                Acknowledged by {s.acknowledgedBy} ·{' '}
                {new Date(s.acknowledgedAt).toLocaleString()}
              </p>
            ) : (
              priority(s) === 0 && (
                <Button
                  disabled={busy}
                  onClick={() =>
                    void command('acknowledge', { sessionId: s.id })
                  }
                >
                  Acknowledge · keep practice paused
                </Button>
              )
            )}
            <p>
              <strong>{s.actor}</strong> · {s.symptom || 'No answer'}
              {s.stopped && ' · Stopped'}
            </p>
            {answers.length ? (
              <ul>
                {answers.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            ) : (
              <p>Daily questions unanswered</p>
            )}
            <small>
              {record.approved?.digest === s.planVersion
                ? 'Current plan'
                : 'Earlier plan'}{' '}
              · {s.planVersion.slice(0, 12)}
            </small>
            <details>
              <summary>Camera evidence and source</summary>
              <p>
                {s.source} · {s.durationSeconds ?? 'Unknown'} seconds of
                participant activity
              </p>
              <pre
                style={{
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                  fontSize: 14,
                }}
              >
                {s.cameraSummary}
              </pre>
            </details>
            {events.length > 0 && (
              <details>
                <summary>Review history ({events.length})</summary>
                <ol>
                  {events.map((e, i) => (
                    <li key={i}>
                      {new Date(e.at).toLocaleString()} · {e.status}
                    </li>
                  ))}
                </ol>
              </details>
            )}
            <form
              key={events.length}
              onSubmit={(event) => {
                event.preventDefault();
                const disposition = new FormData(event.currentTarget).get(
                  'decision',
                );
                if (disposition && !busy)
                  void command('review', { sessionId: s.id, disposition });
              }}
            >
              <label className="care-field">
                Clinician disposition
                <select
                  name="decision"
                  required
                  defaultValue=""
                  disabled={busy}
                >
                  <option value="" disabled>
                    Choose a decision
                  </option>
                  <option
                    disabled={s.status === 'Reviewed — hold for reassessment'}
                  >
                    Hold for clinician reassessment
                  </option>
                  <option
                    disabled={s.status === 'Reviewed — continue approved plan'}
                  >
                    Continue approved plan
                  </option>
                </select>
              </label>
              <Button type="submit" disabled={busy}>
                {events.length ? 'Change decision' : 'Record decision'} ·{' '}
                {report}
              </Button>
            </form>
          </article>
        );
      })}
    </>
  );
}
