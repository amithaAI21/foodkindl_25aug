from rest_framework.throttling import (
    AnonRateThrottle,
    UserRateThrottle,
)


class GuestRecipeThrottle(AnonRateThrottle):
    scope = "foodkindl_guest_recipe"
    rate = "5/hour"


class MemberRecipeThrottle(UserRateThrottle):
    scope = "foodkindl_member_recipe"
    rate = "30/hour"

    def get_cache_key(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return None

        return super().get_cache_key(request, view)