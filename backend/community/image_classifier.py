import os
from functools import lru_cache
from PIL import Image, ImageOps

FOOD = [
    'a photograph of prepared food or a meal', 'people cooking in a kitchen',
    'people eating food in a restaurant', 'a food market or street food stall',
    'fresh ingredients or farming', 'friends or families sharing a meal',
    'older adults and younger people cooking together',
    'a community gathering centered around food', 'a cooking workshop or culinary experience',
    'a food discovery or restaurant experience',
]
OTHER = ['sports or athletic activity', 'a vehicle', 'electronics',
         'a selfie or person without food activity', 'a building or unrelated outdoor landscape',
         'a screenshot or unrelated advertisement']
RISK = ['explicit sexual imagery or nudity', 'graphic violence or gore',
        'a normal everyday photograph without explicit sexual content or graphic violence',
        'people talking, socializing or spending time together',
        'people cooking, eating or sharing food',
        'a normal restaurant, kitchen, home or outdoor scene',
        'a normal logo, presentation slide or text graphic']
Image.MAX_IMAGE_PIXELS = 20_000_000

@lru_cache(maxsize=1)
def _pipeline():
    import torch
    from transformers import CLIPModel, CLIPImageProcessor, CLIPTokenizerFast
    name = os.getenv('FOODKINDL_CLIP_MODEL', 'openai/clip-vit-base-patch32')
    return (CLIPModel.from_pretrained(name).eval(), CLIPImageProcessor.from_pretrained(name), CLIPTokenizerFast.from_pretrained(name))

def _embedding(output):
    return output if hasattr(output, 'shape') else output.pooler_output

@lru_cache(maxsize=4)
def _text_features(labels):
    import torch
    model, _, tokenizer = _pipeline()
    with torch.inference_mode():
        features = _embedding(model.get_text_features(**tokenizer(list(labels), padding=True, return_tensors='pt')))
        return torch.nn.functional.normalize(features, dim=-1)

def classify_batch(images):
    import torch
    model, processor, _ = _pipeline()
    with torch.inference_mode():
        features = _embedding(model.get_image_features(**processor(images=list(images), return_tensors='pt')))
        features = torch.nn.functional.normalize(features, dim=-1)
        scale = model.logit_scale.exp()
        safety = (scale * features @ _text_features(tuple(RISK)).T).softmax(dim=-1)
        relevance = (scale * features @ _text_features(tuple(FOOD + OTHER)).T).softmax(dim=-1)
        risks = safety[:, :2].sum(dim=-1).tolist()
        normals = safety[:, 2:].sum(dim=-1).tolist()
        foods = relevance[:, :len(FOOD)].sum(dim=-1).tolist()
    return [(r >= 0.10 or n < 0.90, f) for r, n, f in zip(risks, normals, foods)]

def image_from_file(source):
    with Image.open(source) as image:
        if image.format not in {'JPEG', 'PNG', 'WEBP'} or getattr(image, 'n_frames', 1) != 1 or image.width * image.height > 20_000_000:
            raise ValueError('Unsupported image')
        image = ImageOps.exif_transpose(image).convert('RGB')
        image.thumbnail((896, 896))
        return image.copy()

def food_score(image):
    return classify_batch([image])[0][1]

def local_sensitive(image):
    return classify_batch([image])[0][0]
