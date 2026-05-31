import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

interface Movimiento {
    monto: number;
}

interface Cliente {
    id: number;
    nombre: string;
    movimientos: Movimiento[];
    saldo?: number;
}

@Component({
    selector: 'app-cliente-list',
    template: `
        <p *ngIf="cargando">Cargando clientes…</p>
        <p *ngIf="error" class="error">{{ error }}</p>
        <div *ngFor="let c of clientes; trackBy: trackById">
            {{ c.nombre }} - {{ c.saldo | currency:'GTQ' }}
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
})

export class ClienteListComponent implements OnInit, OnDestroy {
    clientes: Cliente[] = [];
    cargando = false;
    error: string | null = null;

    private destroy$ = new Subject<void>();

    constructor(private http: HttpClient) {}

    ngOnInit(): void {
        this.cargando = true;
        this.http
            .get<Cliente[]>('/api/clientes')
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (data:any) => {
                    this.clientes = data.map((c:any) => ({
                        ...c,
                        saldo: this.calcularSaldo(c),
                    }));
                    this.cargando = false;
                },
                error: (err:any) => {
                    this.error = 'No se pudieron cargar los clientes.';
                    this.cargando = false;
                    console.error(err);
                },
            });
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    trackById(_: number, c: Cliente): number {
        return c.id;
    }

    private calcularSaldo(c: Cliente): number {
        return (c.movimientos ?? []).reduce((acc, m) => acc + m.monto, 0);
    }
}


