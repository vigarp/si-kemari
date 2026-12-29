export default defineNuxtRouteMiddleware(async (to) => {
  const { fetchMe, isAuthenticated } = useAuth()
  await fetchMe()

  if (!isAuthenticated.value) {
    return navigateTo({
      path: '/login',
      query: { redirect: to.fullPath },
    })
  }
})
