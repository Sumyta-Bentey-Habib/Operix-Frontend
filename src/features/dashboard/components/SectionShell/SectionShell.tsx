import { LoadingState } from "@/components/ui/LoadingState";
import { ErrorState } from "@/components/ui/ErrorState";
import { mapDashboardError } from "../../utils/dashboard-errors";
import styles from "../DashboardAnalytics.module.css";

export const SectionShell = ({
  title,
  description,
  hideHeading = false,
  loading,
  error,
  onRetry,
  children,
}: {
  title: string;
  description?: string;
  /**
   * UI-D05-VP1: keep the section heading for the document outline and for
   * screen-reader navigation, but take it out of the visual flow. `sr-only`
   * also removes the wrapper from the grid, so it costs no row and no gap.
   */
  hideHeading?: boolean;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  children: React.ReactNode;
}) => (
  <section className={styles.card}>
    {hideHeading ? (
      <div className="sr-only">
        <h2>{title}</h2>
      </div>
    ) : (
      <div className={styles.sectionHeader}>
        <div>
          <h2>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
      </div>
    )}
    {loading ? (
      <LoadingState message={`Loading ${title}...`} />
    ) : error ? (
      <ErrorState message={mapDashboardError(error)} onRetry={() => void onRetry()} />
    ) : (
      children
    )}
  </section>
);
