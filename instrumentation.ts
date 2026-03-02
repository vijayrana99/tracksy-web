/**
 * Next.js instrumentation to bootstrap background jobs.
 * This runs on server startup in both development and production.
 */
export async function register() {
    if (process.env.NEXT_RUNTIME === 'nodejs') {
        const { registerJobs } = await import('@/lib/jobs/scheduler')
        registerJobs()
    }
}
