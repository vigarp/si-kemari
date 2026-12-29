export default defineNuxtRouteMiddleware(async (to) => {
  const { fetchMe, isAuthenticated, isAdmin } = useAuth()
  await fetchMe()

  if (!isAuthenticated.value) {
    return navigateTo({
      path: '/login',
      query: { redirect: to.fullPath },
    })
  }

  if (!isAdmin.value) {
    return navigateTo('/')
  }
})
