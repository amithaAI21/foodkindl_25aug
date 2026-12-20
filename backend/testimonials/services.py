from .models import FeatureExperience


def record_feature_experience(user, feature):

    if not user or not user.is_authenticated:
        return

    valid_features = dict(
        FeatureExperience.FEATURE_CHOICES
    )

    if feature not in valid_features:
        raise ValueError("Invalid FoodKindl feature")

    FeatureExperience.objects.get_or_create(
        user=user,
        feature=feature,
    )