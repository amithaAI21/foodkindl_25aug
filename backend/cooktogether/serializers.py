from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import CookTogether, CookTogetherRequest

User = get_user_model()


def safe_member_name(user):
    # A username can be an email address; never use email as a fallback.
    for value in (user.get_full_name(), user.get_username()):
        value = str(value or "").strip()
        if value and "@" not in value:
            return value
    return "FoodKindl Member"


def public_avatar_url(user, request):
    profile = getattr(user, "profile", None)
    if not profile or getattr(profile, "profile_visibility", None) != "public":
        return ""
    url = getattr(profile, "profile_image_1_url", "") or ""
    if not url and getattr(profile, "profile_image_1", None):
        try:
            url = profile.profile_image_1.url
        except (ValueError, AttributeError):
            return ""
    if url.startswith(("https://", "http://")):
        return url
    if url.startswith("/") and not url.startswith("//") and request:
        return request.build_absolute_uri(url)
    return ""


class UserSummarySerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "name", "avatar_url")
        read_only_fields = fields

    def get_name(self, user):
        return safe_member_name(user)

    def get_avatar_url(self, user):
        return public_avatar_url(user, self.context.get("request"))


class InvitedMemberSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "full_name")
        read_only_fields = fields

    def get_full_name(self, user):
        return safe_member_name(user)


class CookTogetherSerializer(serializers.ModelSerializer):
    host = UserSummarySerializer(read_only=True)
    host_name = serializers.SerializerMethodField()
    invited_member_ids = serializers.PrimaryKeyRelatedField(
        source="invited_members", queryset=User.objects.all(), many=True,
        write_only=True, required=False,
    )
    invited_members = InvitedMemberSerializer(many=True, read_only=True)
    is_host = serializers.SerializerMethodField()
    is_invited = serializers.SerializerMethodField()
    my_invitation_status = serializers.SerializerMethodField()
    my_invitation_type = serializers.SerializerMethodField()
    approved_guest_count = serializers.SerializerMethodField()
    invited_guest_count = serializers.SerializerMethodField()
    participants_visible = serializers.SerializerMethodField()
    participants = serializers.SerializerMethodField()

    class Meta:
        model = CookTogether
        fields = (
            "id", "host", "host_name", "title", "dish", "description",
            "event_date", "start_time", "location_name", "exact_address",
            "cover_photo", "visibility", "verified_only", "women_only",
            "host_approval_required", "maximum_guests", "dietary_notes",
            "status", "published_at", "created_at", "updated_at",
            "invited_member_ids", "invited_members", "is_host", "is_invited",
            "my_invitation_status", "my_invitation_type", "approved_guest_count",
            "invited_guest_count", "participants_visible", "participants",
        )
        read_only_fields = (
            "id", "host", "host_name", "status", "published_at", "created_at",
            "updated_at", "invited_members", "is_host", "is_invited",
            "my_invitation_status", "my_invitation_type", "approved_guest_count",
            "invited_guest_count", "participants_visible", "participants",
        )

    def get_host_name(self, obj):
        return safe_member_name(obj.host)

    def get_is_host(self, obj):
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.host_id == request.user.id)

    def _get_my_request(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return None
        prefetched = getattr(obj, "_prefetched_objects_cache", {}).get("join_requests")
        if prefetched is not None:
            return next((item for item in prefetched if item.guest_id == request.user.id), None)
        return obj.join_requests.filter(guest=request.user).first()

    def get_is_invited(self, obj):
        invitation = self._get_my_request(obj)
        return bool(invitation and invitation.invitation_type == CookTogetherRequest.InvitationType.HOST_INVITE)

    def get_my_invitation_status(self, obj):
        invitation = self._get_my_request(obj)
        return invitation.status if invitation else None

    def get_my_invitation_type(self, obj):
        invitation = self._get_my_request(obj)
        return invitation.invitation_type if invitation else None

    def get_approved_guest_count(self, obj):
        return obj.join_requests.filter(
            status=CookTogetherRequest.Status.APPROVED
        ).exclude(guest_id=obj.host_id).values("guest_id").distinct().count()

    def get_participants_visible(self, obj):
        # Do not disclose a private roster to arbitrary logged-in directory users.
        if self.get_is_host(obj):
            return True
        if obj.status != CookTogether.Status.PUBLISHED:
            return False
        invitation = self._get_my_request(obj)
        if not invitation:
            return False
        return (
            invitation.status == CookTogetherRequest.Status.APPROVED
            or (
                invitation.status == CookTogetherRequest.Status.PENDING
                and invitation.invitation_type == CookTogetherRequest.InvitationType.HOST_INVITE
            )
        )

    def get_invited_guest_count(self, obj):
        if not self.get_participants_visible(obj):
            return None
        if obj.status != CookTogether.Status.PUBLISHED:
            return obj.invited_members.exclude(pk=obj.host_id).count()
        return obj.join_requests.filter(
            invitation_type=CookTogetherRequest.InvitationType.HOST_INVITE
        ).exclude(guest_id=obj.host_id).values("guest_id").distinct().count()

    def get_participants(self, obj):
        if not self.get_participants_visible(obj):
            return []
        request = self.context.get("request")
        viewer = getattr(request, "user", None)
        viewer_id = getattr(viewer, "id", None)
        people = {}

        def add(user, response_status):
            if user.id == obj.host_id:
                return
            previous = people.get(user.id)
            if previous and previous["status"] == "confirmed":
                return
            people[user.id] = {
                "id": user.id,
                "name": safe_member_name(user),
                "avatar_url": public_avatar_url(user, request),
                "status": response_status,
                "is_me": user.id == viewer_id,
            }

        # An approved join request or accepted host invitation is confirmed.
        # Only pending HOST_INVITEs are shown as awaiting response.
        # Pending self-requesters and declined invitations are not disclosed.
        prefetched = getattr(obj, "_prefetched_objects_cache", {}).get("join_requests")
        rows = prefetched if prefetched is not None else obj.join_requests.select_related("guest", "guest__profile")
        for item in rows:
            if item.status == CookTogetherRequest.Status.APPROVED:
                add(item.guest, "confirmed")
            elif (
                item.status == CookTogetherRequest.Status.PENDING
                and item.invitation_type == CookTogetherRequest.InvitationType.HOST_INVITE
            ):
                add(item.guest, "pending")

        # A draft is only visible to its host. Clearly distinguish selected
        # people who have not been sent an invitation from pending invitees.
        if obj.status != CookTogether.Status.PUBLISHED and self.get_is_host(obj):
            for guest in obj.invited_members.exclude(pk=obj.host_id).select_related("profile"):
                if guest.id not in people:
                    add(guest, "selected")

        rank = {"confirmed": 0, "pending": 1, "selected": 2}
        return sorted(people.values(), key=lambda person: (
            rank[person["status"]], person["name"].casefold(), person["id"]
        ))

    def validate_invited_members(self, members):
        request = self.context.get("request")
        if request and request.user.is_authenticated and request.user in members:
            raise serializers.ValidationError("You cannot invite yourself.")
        return members

    def validate(self, attrs):
        maximum_guests = attrs.get("maximum_guests", getattr(self.instance, "maximum_guests", 6))
        invited_members = attrs.get("invited_members")
        if invited_members is not None and len(invited_members) > maximum_guests:
            raise serializers.ValidationError({
                "invited_member_ids": "The number of invited members cannot exceed the maximum guest count."
            })
        return attrs

    def create(self, validated_data):
        invited_members = validated_data.pop("invited_members", [])
        cook_together = CookTogether.objects.create(**validated_data)
        if invited_members:
            cook_together.invited_members.set(invited_members)
        return cook_together

    def update(self, instance, validated_data):
        invited_members = validated_data.pop("invited_members", None)
        instance = super().update(instance, validated_data)
        if invited_members is not None:
            instance.invited_members.set(invited_members)
        return instance

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        user = getattr(request, "user", None)
        is_authenticated = bool(user and user.is_authenticated)
        is_host = bool(is_authenticated and instance.host_id == user.id)
        my_request = self._get_my_request(instance)
        is_approved_guest = bool(my_request and my_request.status == CookTogetherRequest.Status.APPROVED)

        if isinstance(data.get("host"), dict):
            data["host"].pop("email", None)

        # Keep actual home addresses private until the guest is approved.
        if not (is_host or is_approved_guest):
            data["exact_address"] = ""

        # Legacy invitation list remains host-only. Other authorized participants
        # receive the minimal roster, not the full invited_members relation.
        if not is_host:
            data["invited_members"] = []
        else:
            for member in data.get("invited_members", []):
                member.pop("email", None)
        return data


class JoinRequestSerializer(serializers.ModelSerializer):
    guest = UserSummarySerializer(read_only=True)
    cook_together_details = CookTogetherSerializer(source="cook_together", read_only=True)

    class Meta:
        model = CookTogetherRequest
        fields = (
            "id", "cook_together", "cook_together_details", "guest", "note",
            "status", "invitation_type", "created_at", "updated_at",
        )
        read_only_fields = ("guest", "status", "invitation_type", "created_at", "updated_at")
