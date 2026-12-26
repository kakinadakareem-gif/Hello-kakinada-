'use client'
export default function E({ reset }: { reset: () => void }) { return <div className="wrap py-14"><h1>This page could not be loaded</h1><p className="my-4">The problem is on our side and is usually brief.</p><button className="btn" onClick={reset}>Try again</button></div> }
