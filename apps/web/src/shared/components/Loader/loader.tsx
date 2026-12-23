import styles from './loader.module.css'

export function Loader({ label = 'Loading' }: { label?: string }) {
    return (
        <div
            className={styles.loader}
            role="status"
            aria-label={label}
        >
            <div className={styles.dots} aria-hidden="true">
                <span />
                <span />
                <span />
            </div>
        </div>
    )
}
