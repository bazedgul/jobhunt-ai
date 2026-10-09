/**
 * Keep a bounded history of careers snapshots for one user/company pair.
 * Kept outside the CLI runner so this behaviour is directly testable.
 */
export async function pruneOldSnapshots(client, companyId, userId, maxSnapshots = 5) {
  const { data: snapshots, error: readError } = await client
    .from('careers_snapshots')
    .select('id, captured_at')
    .eq('company_id', companyId)
    .eq('user_id', userId)
    .order('captured_at', { ascending: false })

  if (readError) throw readError
  if (!snapshots || snapshots.length <= maxSnapshots) return 0

  const idsToDelete = snapshots.slice(maxSnapshots).map(snapshot => snapshot.id)
  const { error: deleteError } = await client
    .from('careers_snapshots')
    .delete()
    .in('id', idsToDelete)
    .eq('user_id', userId)

  if (deleteError) throw deleteError
  return idsToDelete.length
}

export default { pruneOldSnapshots }
