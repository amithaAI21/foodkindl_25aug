
from django.contrib import admin
from django.urls import reverse
from django.utils import timezone
from django.utils.html import format_html

from .models import (Profile,FoodKindlMember,RestaurantPartner)


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):

    # -----------------------------------------
    # ADMIN LIST DISPLAY
    # -----------------------------------------

    list_display = (
        "user",
        "phone_number_display",
        "account_type_badge",
        "preferred_portal",
        "member_profile_enabled",
        "profile_visibility",
        "city",
        "gender",
        "dietary_preference",
        "email_verified_badge",
        "created_at",
    )

    # -----------------------------------------
    # FILTERS
    # -----------------------------------------

    list_filter = (
        "account_type",
        "preferred_portal",
        "member_profile_enabled",
        "profile_visibility",
        ("email_verified_at", admin.EmptyFieldListFilter),
        "gender",
        "dietary_preference",
        "women_only_mode",
        "created_at",
    )

    # -----------------------------------------
    # SEARCH
    # -----------------------------------------

    search_fields = (
        "user__email",
        "user__first_name",
        "user__last_name",
        "phone_number",
        "city",
        "locality",
        "postcode",
        "college_workplace",
        "role",
    )

    ordering = ("-created_at",)

    list_select_related = ("user",)

    # -----------------------------------------
    # READ ONLY FIELDS
    # -----------------------------------------

    readonly_fields = (
        "created_at",
        "updated_at",
        "email_address",
        "email_verified_at",
        "email_verified_badge",
        "account_type_summary",
        "verification_summary",
    )

    filter_horizontal = ("blocked_users",)

    # -----------------------------------------
    # ADMIN PROFILE SECTIONS
    # -----------------------------------------

    fieldsets = (

        (
            "Account",
            {
                "fields": (
                    "user",
                    "phone_number",
                    "account_type",
                    "preferred_portal",
                    "member_profile_enabled",
                    "profile_visibility",
                    "account_type_summary",
                )
            },
        ),

        (
            "Profile Information",
            {
                "fields": (
                    "bio",
                    "city",
                    "locality",
                    "postcode",
                    "college_workplace",
                    "role",
                    "gender",
                    "dietary_preference",
                    "women_only_mode",
                )
            },
        ),

        (
            "Food Preferences",
            {
                "fields": (
                    "interests",
                    "favorite_cuisines",
                    "food_connection_preferences",
                )
            },
        ),

        (
            "Profile Photos",
            {
                "fields": (
                    "profile_image_1",
                    "profile_image_1_blob_key",
                    "profile_image_1_url",
                    "profile_image_2",
                    "profile_image_2_blob_key",
                    "profile_image_2_url",
                    "profile_image_3",
                    "profile_image_3_blob_key",
                    "profile_image_3_url",
                ),
                "classes": ("collapse",),
            },
        ),

        (
            "Email Verification",
            {
                "fields": (
                    "email_address",
                    "email_verified_badge",
                    "email_verified_at",
                    "verification_summary",
                )
            },
        ),

        (
            "Blocked Members",
            {
                "fields": ("blocked_users",),
                "classes": ("collapse",),
            },
        ),

        (
            "Timestamps",
            {
                "fields": (
                    "created_at",
                    "updated_at",
                ),
                "classes": ("collapse",),
            },
        ),
    )

    # -----------------------------------------
    # BULK ADMIN ACTIONS
    # -----------------------------------------

    actions = (
        "mark_as_member",
        "mark_as_restaurant_partner",
        "enable_member_profile",
        "disable_member_profile",
    )

    # -----------------------------------------
    # PHONE NUMBER DISPLAY
    # -----------------------------------------

    @admin.display(
        description="Phone Number",
        ordering="phone_number",
    )
    def phone_number_display(self, obj):
        if not obj:
            return "-"

        return obj.phone_number or "-"

    # -----------------------------------------
    # ACCOUNT TYPE BADGE
    # -----------------------------------------

    @admin.display(
        description="Account Type",
        ordering="account_type",
    )
    def account_type_badge(self, obj):

        partner = obj.account_type == "partner"

        return format_html(
            '<strong style="color:{};background:{};'
            'padding:5px 9px;border-radius:999px;'
            'font-size:12px;">{}</strong>',
            "#c2410c" if partner else "#166534",
            "#fff7ed" if partner else "#ecfdf5",
            "Restaurant Partner"
            if partner
            else "FoodKindl Member",
        )

    # -----------------------------------------
    # EMAIL ADDRESS
    # -----------------------------------------

    @admin.display(description="Email Address")
    def email_address(self, obj):

        if not obj or not obj.user_id:
            return "-"

        return obj.user.email or "-"

    # -----------------------------------------
    # EMAIL VERIFICATION BADGE
    # -----------------------------------------

    @admin.display(
        description="Email Verified",
        boolean=True,
        ordering="email_verified_at",
    )
    def email_verified_badge(self, obj):

        return bool(
            obj and obj.is_email_verified
        )

    # -----------------------------------------
    # EMAIL VERIFICATION INFORMATION
    # -----------------------------------------

    @admin.display(
        description="Email Verification Information"
    )
    def verification_summary(self, obj):

        if not obj or not obj.pk:
            return "Save the profile first."

        if obj.is_email_verified:
            return (
                "Email verified through the verification link. "
                "This confirms access to the email address, "
                "not the person's identity."
            )

        return (
            "Email not verified. The user must open the "
            "verification email and click its link "
            "before logging in."
        )

    # -----------------------------------------
    # ACCOUNT EXPERIENCE
    # -----------------------------------------

    @admin.display(description="Account Experience")
    def account_type_summary(self, obj):

        if not obj or not obj.pk:
            return "Save the profile first."

        if obj.account_type == "partner":
            return (
                "Restaurant Partner: restaurant ownership, "
                "team access and permissions are managed "
                "through RestaurantTeamMember."
            )

        return (
            "FoodKindl Member: discover people, "
            "share food experiences and create food plans."
        )

    # -----------------------------------------
    # READONLY FIELD CONTROL
    # -----------------------------------------

    def get_readonly_fields(self, request, obj=None):

        fields = super().get_readonly_fields(
            request,
            obj,
        )

        # Keep verification attached to the
        # original user account.
        if obj:
            return (*fields, "user")

        return fields

    # -----------------------------------------
    # MARK AS MEMBER
    # -----------------------------------------

    @admin.action(
        description="Set selected profiles as FoodKindl Members"
    )
    def mark_as_member(self, request, queryset):

        count = queryset.update(
            account_type="member",
            preferred_portal="member",
            member_profile_enabled=True,
            updated_at=timezone.now(),
        )

        self.message_user(
            request,
            f"{count} profile(s) set as FoodKindl Member.",
        )

    # -----------------------------------------
    # MARK AS RESTAURANT PARTNER
    # -----------------------------------------

    @admin.action(
        description="Set selected profiles as Restaurant Partners"
    )
    def mark_as_restaurant_partner(
        self,
        request,
        queryset,
    ):

        count = queryset.update(
            account_type="partner",
            preferred_portal="restaurant",
            member_profile_enabled=False,
            updated_at=timezone.now(),
        )

        self.message_user(
            request,
            f"{count} profile(s) set as Restaurant Partner.",
        )

    # -----------------------------------------
    # ENABLE MEMBER PROFILE
    # -----------------------------------------

    @admin.action(
        description="Enable FoodKindl member profile"
    )
    def enable_member_profile(
        self,
        request,
        queryset,
    ):

        count = queryset.update(
            member_profile_enabled=True,
            updated_at=timezone.now(),
        )

        self.message_user(
            request,
            f"{count} member profile(s) enabled.",
        )

    # -----------------------------------------
    # DISABLE PARTNER MEMBER PROFILE
    # -----------------------------------------

    @admin.action(
        description="Disable member profile for restaurant partners"
    )
    def disable_member_profile(
        self,
        request,
        queryset,
    ):

        count = queryset.filter(
            account_type="partner"
        ).update(
            member_profile_enabled=False,
            updated_at=timezone.now(),
        )

        self.message_user(
            request,
            f"{count} partner member profile(s) disabled. "
            "Member accounts remain enabled.",
        )


# =====================================================
# REGISTERED ACCOUNT ADMIN
# =====================================================

class RegisteredAccountAdmin(admin.ModelAdmin):

    list_display = (
        "full_name",
        "email_address",
        "phone_number",
        "city",
        "email_verified",
        "account_active",
        "created_at",
    )

    list_filter = (
        ("email_verified_at", admin.EmptyFieldListFilter),
        "user__is_active",
        "city",
        "created_at",
    )

    search_fields = (
        "user__username",
        "user__first_name",
        "user__last_name",
        "user__email",
        "phone_number",
        "city",
    )

    list_select_related = ("user",)

    ordering = ("-created_at",)

    list_per_page = 25

    readonly_fields = (
        "full_name",
        "email_address",
        "phone_number",
        "city",
        "email_verified",
        "account_active",
        "account_type",
        "preferred_portal",
        "created_at",
        "updated_at",
    )

    fields = readonly_fields

    actions = None

    @admin.display(description="Full Name")
    def full_name(self, obj):
        return (
            obj.user.get_full_name()
            or obj.user.username
        )

    @admin.display(
        description="Email Address",
        ordering="user__email",
    )
    def email_address(self, obj):
        return obj.user.email or "-"

    @admin.display(
        description="Email Verified",
        boolean=True,
    )
    def email_verified(self, obj):
        return obj.is_email_verified

    @admin.display(
        description="Active Account",
        boolean=True,
    )
    def account_active(self, obj):
        return obj.user.is_active

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


# =====================================================
# FOODKINDL MEMBERS ADMIN
# =====================================================

@admin.register(FoodKindlMember)
class FoodKindlMemberAdmin(RegisteredAccountAdmin):

    def get_queryset(self, request):

        return super().get_queryset(request).filter(
            account_type="member",
            user__is_staff=False,
            user__is_superuser=False,
        )


# =====================================================
# RESTAURANT PARTNERS ADMIN
# =====================================================

@admin.register(RestaurantPartner)
class RestaurantPartnerAdmin(RegisteredAccountAdmin):

    def get_queryset(self, request):

        return super().get_queryset(request).filter(
            account_type="partner",
            user__is_staff=False,
            user__is_superuser=False,
        )