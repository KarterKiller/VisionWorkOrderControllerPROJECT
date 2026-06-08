public with sharing class VisionWorkOrderController {

    private static final String VISION_ENDPOINT =
        'https://vision-work-order-api-lxelir.5sc6y6-4.usa-e2.cloudhub.io/analyze-image';

    @AuraEnabled
    public static Map<String, Object> analyzeAndCreateWorkOrder(
        String imageBase64,
        String accountId,
        String fileName
    ) {
        if (String.isBlank(imageBase64)) {
            throw new AuraHandledException('Image manquante.');
        }
        try {
            // --- Appel MuleSoft → Google Vision ---
            HttpRequest req = new HttpRequest();
            req.setEndpoint(VISION_ENDPOINT);
            req.setMethod('POST');
            req.setHeader('Content-Type', 'application/json');
            req.setBody(JSON.serialize(new Map<String, String>{
                'imageBase64' => imageBase64,
                'fileName'    => fileName
            }));
            req.setTimeout(15000);

            HttpResponse res = new Http().send(req);
            if (res.getStatusCode() != 200) {
                throw new AuraHandledException('Vision API error: ' + res.getStatus());
            }

            Map<String, Object> visionResult =
                (Map<String, Object>) JSON.deserializeUntyped(res.getBody());
            Map<String, Object> suggestion =
                (Map<String, Object>) visionResult.get('workOrderSuggestion');

            // --- Création Work Order ---
            WorkOrder wo = new WorkOrder();
            wo.Subject      = (String) suggestion.get('subject');
            wo.Description  = (String) suggestion.get('description');
            if (String.isNotBlank(accountId)) {
                wo.AccountId = accountId;
            }
            insert wo;

            return new Map<String, Object>{
                'workOrderId'   => wo.Id,
                'subject'       => wo.Subject,
                'description'   => wo.Description,
                'equipmentType' => suggestion.get('equipmentType'),
                'serialNumber'  => suggestion.get('serialNumber'),
                'labels'        => visionResult.get('labels')
            };

        } catch (Exception e) {
            throw new AuraHandledException('Erreur : ' + e.getMessage());
        }
    }
}