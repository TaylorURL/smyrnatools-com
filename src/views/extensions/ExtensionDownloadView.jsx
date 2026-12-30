import React, { useCallback, useEffect, useState } from 'react'

import Notice from '../../components/layout/Notice'
import PageHeader from '../../components/layout/PageHeader'
import { ExtensionService } from '../../services/extensions/ExtensionService'
import { DateUtility } from '../../utils/dates/DateUtility'
import { saveBlob } from '../../utils/exports/FileDownloadUtility'

/** The newest Smyrna Tools browser extension as a zip. */
export default function ExtensionDownloadView() {
    const [release, setRelease] = useState(null)
    const [error, setError] = useState('')
    const [isDownloading, setIsDownloading] = useState(false)

    const load = useCallback(async () => {
        setError('')
        try {
            setRelease(await ExtensionService.fetchLatest())
        } catch (err) {
            setError(err.message)
        }
    }, [])

    useEffect(() => {
        load()
    }, [load])

    const handleDownload = async () => {
        setError('')
        setIsDownloading(true)
        try {
            saveBlob(await ExtensionService.download(), release.fileName)
        } catch (err) {
            setError(err.message)
        } finally {
            setIsDownloading(false)
        }
    }

    return (
        <div className="min-h-full bg-bg-secondary pb-6">
            <PageHeader title="Extension Download" />
            <div className="flex max-w-xl flex-col gap-4 px-4 md:px-6">
                {error && (
                    <Notice
                        tone="danger"
                        role="alert"
                        action={
                            !release && (
                                <button type="button" className="btn-secondary" onClick={load}>
                                    Try Again
                                </button>
                            )
                        }
                    >
                        {error}
                    </Notice>
                )}
                {release && (
                    <section className="flex animate-fade-in flex-wrap items-center gap-4 rounded-card border border-border-light bg-bg-primary p-4 motion-reduce:animate-none">
                        <div className="min-w-0 grow">
                            <h2 className="m-0 font-heading text-[15px] font-semibold text-text-primary">
                                Smyrna Tools {release.version}
                            </h2>
                            {release.releasedAt && (
                                <p className="m-0 mt-1 text-sm text-text-secondary">
                                    Added {DateUtility.formatDateTime(release.releasedAt)}
                                </p>
                            )}
                        </div>
                        <button
                            type="button"
                            className="btn-primary max-md:w-full max-md:justify-center"
                            onClick={handleDownload}
                            disabled={isDownloading}
                        >
                            {isDownloading ? 'Downloading...' : 'Download Zip'}
                        </button>
                    </section>
                )}
            </div>
        </div>
    )
}
