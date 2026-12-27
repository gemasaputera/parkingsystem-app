import { Redirect } from 'expo-router';

/**
 * Temporary entry — replaced in task 4.4 by the session bootstrap gate
 * that routes by restored session and role.
 */
export default function IndexRedirect() {
  return <Redirect href="/login" />;
}
