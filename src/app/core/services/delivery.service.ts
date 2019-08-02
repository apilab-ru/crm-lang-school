import { Injectable } from '@angular/core';
import { CrmHttpService } from '../crm-http.service';
import { Observable } from 'rxjs';
import { BaseResponse, Delivery, DeliveryDetails, DeliveryItem } from '../../../api';

@Injectable({
  providedIn: 'root'
})
export class DeliveryService {

  constructor(
    private http: CrmHttpService,
  ) { }

  getList(): Observable<DeliveryItem[]> {
    return this.http.get<DeliveryItem[]>('delivery');
  }

  loadDelivery(deliveryId: number): Observable<DeliveryDetails> {
    return this.http.get<DeliveryDetails>(`delivery/${deliveryId}`);
  }

  addDelivery(delivery: DeliveryDetails): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`delivery`, delivery);
  }

  updateDelivery(delivery: DeliveryDetails, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`delivery/${id}`, delivery);
  }

  cancelDelivery(deliveryId: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`delivery/${deliveryId}/active`, { active: false });
  }
}
