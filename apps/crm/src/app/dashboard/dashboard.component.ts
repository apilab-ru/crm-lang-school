import { AfterViewInit, Component } from '@angular/core';
import { DateDto, LeadStatistic, Statistic, StatisticLeadTotal } from '../../api';
import { StatisticService } from './statistic.service';
import { SpinnerService } from '../core/spinner.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { DateService, TimeUnit } from '../core/date.service';
import { LeadsStatuses } from '../leads/leads.service';
import { SortFunction } from '../shared/grid/utils';
import { ChartLine, ColorSchema, LineData } from '../../api/api-dashboard';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  providers: [
    StatisticService
  ]
})
export class DashboardComponent implements AfterViewInit {

  statistic: Statistic;

  statuses = LeadsStatuses;

  modes = [
    {
      key: 'day',
      title: 'По дням'
    },
    {
      key: 'week',
      title: 'По неделям'
    },
    {
      key: 'month',
      title: 'По месяцам'
    },
    {
      key: 'year',
      title: 'По годам'
    }
  ];

  form: FormGroup;

  lineChartData: ChartLine[] = [
    { data: [], label: 'Новый' }, // Синий
    { data: [], label: 'В работе' }, // Зелёный
    { data: [], label: 'Отменён' }, // Красный
    { data: [], label: 'Завершён' } // Желтый
  ];

  lineChartLabels: string[] = [];

  lineChartOptions: any = {
    responsive: true
  };

  lineChartColors: Array<any> = [
    {
      backgroundColor: ColorSchema.new.opacity,
      borderColor: ColorSchema.new.border,
      pointBackgroundColor: ColorSchema.new.secondary,
      pointBorderColor: ColorSchema.new.background,
      pointHoverBackgroundColor: ColorSchema.new.background,
      pointHoverBorderColor: ColorSchema.new.secondary
    },
    {
      backgroundColor: ColorSchema.work.opacity,
      borderColor: ColorSchema.work.border,
      pointBackgroundColor: ColorSchema.work.secondary,
      pointBorderColor: ColorSchema.work.background,
      pointHoverBackgroundColor: ColorSchema.work.background,
      pointHoverBorderColor: ColorSchema.work.secondary
    },
    {
      backgroundColor: ColorSchema.cancel.opacity,
      borderColor: ColorSchema.cancel.border,
      pointBackgroundColor: ColorSchema.cancel.secondary,
      pointBorderColor: ColorSchema.cancel.background,
      pointHoverBackgroundColor: ColorSchema.cancel.background,
      pointHoverBorderColor: ColorSchema.cancel.secondary
    },
    {
      backgroundColor: ColorSchema.complete.opacity,
      borderColor: ColorSchema.complete.border,
      pointBackgroundColor: ColorSchema.complete.secondary,
      pointBorderColor: ColorSchema.complete.background,
      pointHoverBackgroundColor: ColorSchema.complete.background,
      pointHoverBorderColor: ColorSchema.complete.secondary
    },
  ];

  lineChartLegend = true;

  lineChartType = 'line';

  lines: LineData[];

  loading = true;

  statisticLeadTotal: StatisticLeadTotal;

  constructor(private statisticService: StatisticService,
              private fb: FormBuilder,
              private dateService: DateService,
              private spinner: SpinnerService) {
    this.initForm();
  }

  ngAfterViewInit(): void {
    this.loadStatistic();
    this.load();
  }

  get dateCompare(): SortFunction {
    return (a: DateDto, b: DateDto) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }

  loadStatistic(): void {
    this.spinner.show();
    this.statisticService
      .loadTotal()
      .subscribe(statistic => {
        this.spinner.hide();
        this.statistic = statistic;
      }, er => {
        this.spinner.hide();
      });
  }

  load(): void {
    this.spinner.show();
    this.loading = true;
    this.statisticService.loadStatistic(
      this.form.value.from,
      this.form.value.to,
      this.form.value.mode
    ).subscribe(data => {
      this.spinner.hide();
      this.loading = false;
      this.statisticLeadTotal = data.totalStatistic;
      this.gen(data.list);
    });
  }

  initForm(): void {
    this.form = this.fb.group({
      from: this.dateService.add(
        this.dateService.getDtoNow(),
        -1,
        TimeUnit.MONTH
      ),
      to: this.dateService.getDtoNow(),
      mode: 'day'
    });
  }

  gen(data: LeadStatistic): void {

    this.lineChartData = [
      { data: data.new, label: 'Новый' },
      { data: data.work, label: 'В работе' },
      { data: data.cancel, label: 'Отменён' },
      { data: data.complete, label: 'Завершён' },
    ];

    while (this.lineChartLabels.length) {
      this.lineChartLabels.splice(0, 1);
    }

    data.keys.map(date => {
      return this.getMark(date);
    }).forEach(it => {
      this.lineChartLabels.push(it);
    });

    this.lines = [];
    data.keys.forEach((date, i) => {
      this.lines.push({
        date: this.getMark(date),
        dateDto: date,
        new: data.new[i],
        work: data.work[i],
        complete: data.complete[i],
        cancel: data.cancel[i]
      });
    });
  }

  getMark(date: DateDto): string {
    switch (this.form.value.mode) {
      case 'day':
        return this.dateService.getStringFromDto(date, true);

      case 'week':
        return this.dateService.getStringFromDto(date, true);

      case 'month':
        return this.dateService.months[date.month - 1];

      case 'year':
        return date.year.toString();
    }
  }

  get listFromFilter(): LineData[] {
    if (!this.lines) {
      return null;
    }
    return [
      ...this.lines,
      this.totalFromFilter
    ];
  }

  get totalFromFilter(): LineData {
    const list = this.lines;

    const total: LineData = {
      date: 'Всего',
      dateDto: null,
      new: 0,
      work: 0,
      cancel: 0,
      complete: 0
    };

    if (!list) {
      return total;
    }

    list.forEach(item => {
      total.new += item.new;
      total.work += item.work;
      total.cancel += item.cancel;
      total.complete += item.complete;
    });

    return total;
  }

}
