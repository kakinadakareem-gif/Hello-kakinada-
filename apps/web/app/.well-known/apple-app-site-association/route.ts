/* The same for iPhone. APPLE_TEAM_ID is on the membership page of the Apple developer account. */
export const dynamic = 'force-dynamic'
export const GET = () => { const team = process.env.APPLE_TEAM_ID; return team ? Response.json({ applinks: { details: [{ appIDs: [`${team}.${process.env.IOS_BUNDLE_ID ?? 'in.hellokakinada.app'}`], components: [{ '/': '/listing/*' }] }] } }) : new Response('Not set up', { status: 404 }) }
